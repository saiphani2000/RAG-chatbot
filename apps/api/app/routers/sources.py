"""Sources API - add website URL, add FAQ, upload files, view status."""

import os
import shutil
import threading
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlmodel import Session, select, func
from pydantic import BaseModel
from typing import Optional

from app.database import get_session
from app.models import Source, Document, Chunk
from app.plan_limits import check_sources_limit
from app.tasks import run_website_ingestion, run_faq_ingestion
from app.file_ingestion import run_file_ingestion, SUPPORTED_EXTENSIONS
from app.chromadb_client import delete_chunks_from_chroma

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

router = APIRouter(prefix="/sources", tags=["sources"])


class AddWebsiteRequest(BaseModel):
    org_id: str
    name: str
    url: str
    depth: int = 2


class AddFAQRequest(BaseModel):
    org_id: str
    name: str
    items: list[dict]  # [{question, answer}, ...]


get_session_dep = get_session


def _source_detail(source: Source, session: Session) -> dict:
    """Build a detailed source dict with document and chunk counts."""
    docs = list(session.exec(select(Document).where(Document.source_id == source.id)))
    doc_count = len(docs)
    chunk_count = 0
    doc_list = []
    for doc in docs:
        chunks = list(session.exec(select(Chunk).where(Chunk.document_id == doc.id)))
        chunk_count += len(chunks)
        doc_list.append({
            "id": doc.id,
            "title": doc.title,
            "url": doc.url,
            "chunk_count": len(chunks),
            "created_at": doc.created_at.isoformat(),
        })
    config = source.config or {}
    return {
        "id": source.id,
        "name": source.name,
        "type": source.type,
        "status": source.status,
        "status_message": source.status_message,
        "url": config.get("url") if source.type == "website" else None,
        "faq_count": len(config.get("items", [])) if source.type == "faq" else None,
        "filename": config.get("filename") if source.type == "file" else None,
        "file_ext": config.get("ext") if source.type == "file" else None,
        "doc_count": doc_count,
        "chunk_count": chunk_count,
        "documents": doc_list,
        "created_at": source.created_at.isoformat(),
        "updated_at": source.updated_at.isoformat(),
    }


@router.post("/website")
def add_website(req: AddWebsiteRequest, session: Session = Depends(get_session_dep)):
    check_sources_limit(session, req.org_id)
    source = Source(
        org_id=req.org_id,
        type="website",
        name=req.name,
        config={"url": req.url, "depth": req.depth},
        status="pending",
    )
    session.add(source)
    session.commit()
    session.refresh(source)
    # Run ingestion in background thread so it works without a Celery worker
    threading.Thread(target=run_website_ingestion, args=(source.id,), daemon=True).start()
    return {"id": source.id, "status": source.status}


@router.post("/faq")
def add_faq(req: AddFAQRequest, session: Session = Depends(get_session_dep)):
    check_sources_limit(session, req.org_id)
    source = Source(
        org_id=req.org_id,
        type="faq",
        name=req.name,
        config={"items": req.items},
        status="pending",
    )
    session.add(source)
    session.commit()
    session.refresh(source)
    # Run ingestion in background thread so it works without a Celery worker
    threading.Thread(target=run_faq_ingestion, args=(source.id,), daemon=True).start()
    return {"id": source.id, "status": source.status}


@router.post("/upload")
def upload_file(
    org_id: str = Form(...),
    name: str = Form(""),
    file: UploadFile = File(...),
    session: Session = Depends(get_session_dep),
):
    """Upload a document file (PDF, DOCX, TXT, MD, CSV, HTML) and queue indexing."""
    check_sources_limit(session, org_id)
    filename = file.filename or "upload"
    ext = os.path.splitext(filename)[1].lower()

    if ext not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Supported: {', '.join(sorted(SUPPORTED_EXTENSIONS))}",
        )

    # Save file to disk with a unique name
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest_path = os.path.join(UPLOAD_DIR, unique_name)
    with open(dest_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    source = Source(
        org_id=org_id,
        type="file",
        name=name or filename,
        config={
            "file_path": dest_path,
            "filename": filename,
            "original_name": filename,
            "ext": ext,
        },
        status="pending",
    )
    session.add(source)
    session.commit()
    session.refresh(source)
    # Run ingestion in background thread so status updates without a Celery worker
    threading.Thread(target=run_file_ingestion, args=(source.id,), daemon=True).start()
    return {"id": source.id, "status": source.status, "filename": filename}


@router.get("")
def list_sources(org_id: str, session: Session = Depends(get_session_dep)):
    sources = list(session.exec(
        select(Source).where(Source.org_id == org_id).order_by(Source.created_at.desc())
    ))
    return [_source_detail(s, session) for s in sources]


@router.get("/{source_id}")
def get_source(source_id: str, org_id: str, session: Session = Depends(get_session_dep)):
    source = session.get(Source, source_id)
    if not source or source.org_id != org_id:
        raise HTTPException(status_code=404, detail="Source not found")
    return _source_detail(source, session)


@router.delete("/{source_id}")
def delete_source(source_id: str, org_id: str, session: Session = Depends(get_session_dep)):
    source = session.get(Source, source_id)
    if not source or source.org_id != org_id:
        raise HTTPException(status_code=404, detail="Source not found")
    # Delete chunks from ChromaDB first
    docs = list(session.exec(select(Document).where(Document.source_id == source_id)))
    chunk_ids = []
    for doc in docs:
        chunks = list(session.exec(select(Chunk).where(Chunk.document_id == doc.id)))
        for c in chunks:
            chunk_ids.append(c.id)
            session.delete(c)
        session.delete(doc)
    if chunk_ids:
        try:
            delete_chunks_from_chroma(org_id, chunk_ids)
        except Exception:
            pass
    session.delete(source)
    session.commit()
    return {"deleted": source_id}
