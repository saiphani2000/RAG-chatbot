"""File ingestion helpers and Celery task for uploaded documents."""

import csv
import logging
import os

from sqlmodel import Session

from app.celery_app import celery_app
from app.chromadb_client import add_chunks_to_chroma
from app.chunking import chunk_text
from app.database import engine
from app.embeddings import get_embedding
from app.models import Chunk, Document, Source

logger = logging.getLogger(__name__)

# Supported formats
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md", ".rst", ".csv", ".html", ".htm"}


def _extract_readable_html(html: str, filename: str) -> tuple[str, str]:
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    title = ""
    t = soup.find("title")
    if t:
        title = t.get_text(strip=True)
    if not title:
        h1 = soup.find("h1")
        if h1:
            title = h1.get_text(strip=True)
    body = soup.find("body") or soup
    return title or filename, body.get_text(separator="\n\n", strip=True)


def extract_text_from_file(file_path: str, filename: str) -> tuple[str, str]:
    """Return (title, full_text) from an uploaded file."""
    ext = os.path.splitext(filename)[1].lower()
    base_title = os.path.splitext(filename)[0].replace("_", " ").replace("-", " ")

    if ext == ".pdf":
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        pages = []
        for page in reader.pages:
            t = page.extract_text()
            if t and t.strip():
                pages.append(t.strip())
        text = "\n\n".join(pages)
        meta = reader.metadata
        if meta and getattr(meta, "title", None):
            base_title = str(meta.title)
        return base_title, text

    if ext == ".docx":
        from docx import Document as DocxDocument
        doc = DocxDocument(file_path)
        parts = []
        for para in doc.paragraphs:
            if para.text.strip():
                parts.append(para.text.strip())
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return base_title, "\n\n".join(parts)

    if ext in (".txt", ".md", ".rst"):
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
        title = base_title
        for line in text.splitlines():
            clean = line.strip().lstrip("#").strip()
            if clean:
                title = clean[:200]
                break
        return title, text

    if ext == ".csv":
        rows = []
        with open(file_path, "r", encoding="utf-8", errors="ignore", newline="") as f:
            reader = csv.reader(f)
            headers: list[str] | None = None
            for i, row in enumerate(reader):
                if i == 0:
                    headers = [h.strip() for h in row]
                    rows.append(" | ".join(headers))
                else:
                    if headers:
                        parts = [f"{h}: {v}" for h, v in zip(headers, row) if v.strip()]
                        if parts:
                            rows.append(" | ".join(parts))
                    else:
                        rows.append(" | ".join(v.strip() for v in row if v.strip()))
        return base_title, "\n\n".join(rows)

    if ext in (".html", ".htm"):
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            html = f.read()
        return _extract_readable_html(html, base_title)

    # Fallback: plain text read
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return base_title, f.read()


def index_text(source_id: str, org_id: str, title: str, text: str, filename: str) -> int:
    """Chunk, embed, and store text in SQLite + ChromaDB. Returns chunk count."""
    if not text.strip():
        return 0

    chunks = chunk_text(text, min_tokens=300, max_tokens=800, overlap_tokens=100)
    if not chunks:
        chunks = [text[:3000]]

    with Session(engine) as session:
        doc = Document(
            source_id=source_id,
            url=None,
            title=title[:500],
            content=text,
            doc_metadata={"filename": filename},
        )
        session.add(doc)
        session.commit()
        session.refresh(doc)

        chroma_batch = []
        for i, chunk_content in enumerate(chunks):
            try:
                emb = get_embedding(chunk_content)
            except Exception:
                continue
            chunk = Chunk(
                org_id=org_id,
                document_id=doc.id,
                content=chunk_content,
                chunk_index=i,
                chunk_metadata={"filename": filename, "title": title, "url": None},
            )
            session.add(chunk)
            session.flush()
            chroma_batch.append({
                "id": chunk.id,
                "embedding": emb,
                "document": chunk_content,
                "metadata": {
                    "document_id": doc.id,
                    "url": "",
                    "title": title,
                    "chunk_index": i,
                    "filename": filename,
                },
            })
        session.commit()

        if chroma_batch:
            try:
                add_chunks_to_chroma(org_id, chroma_batch)
            except Exception as e:
                logger.exception("Failed to add chunks to ChromaDB for org_id=%s: %s", org_id, e)

    return len(chroma_batch)


def run_file_ingestion(source_id: str) -> None:
    """Run file ingestion in-process. Used by API (background thread) and Celery task."""
    with Session(engine) as session:
        source = session.get(Source, source_id)
        if not source or source.type != "file":
            return
        config = source.config or {}
        file_path = config.get("file_path", "")
        filename = config.get("filename", os.path.basename(file_path))
        org_id = source.org_id

        if not file_path or not os.path.exists(file_path):
            source.status = "failed"
            source.status_message = f"File not found: {filename}"
            session.commit()
            return

        source.status = "processing"
        session.commit()

    try:
        title, text = extract_text_from_file(file_path, filename)
        count = index_text(source_id, org_id, title, text, filename)

        with Session(engine) as session:
            src = session.get(Source, source_id)
            if src:
                src.status = "ready"
                src.status_message = f"Indexed {count} chunks"
                session.commit()
    except Exception as exc:
        with Session(engine) as session:
            src = session.get(Source, source_id)
            if src:
                src.status = "failed"
                src.status_message = str(exc)[:500]
                session.commit()
        raise


@celery_app.task(bind=True, max_retries=3)
def ingest_file_source(self, source_id: str):
    """Celery task: run file ingestion (for when a worker is deployed)."""
    try:
        run_file_ingestion(source_id)
    except Exception as exc:
        raise self.retry(exc=exc, countdown=5)
