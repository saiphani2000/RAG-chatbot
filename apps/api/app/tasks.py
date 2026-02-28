"""Celery tasks for knowledge ingestion."""

import io
import os
import csv
import httpx
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse
from sqlmodel import Session, select
from app.celery_app import celery_app
from app.database import engine
from app.models import Source, Document, Chunk
from app.chunking import chunk_text
from app.embeddings import get_embedding
from app.chromadb_client import add_chunks_to_chroma, delete_chunks_from_chroma
from config import get_settings

settings = get_settings()


def _extract_readable_text(html: str, url: str) -> tuple[str, str]:
    """Extract readable text and title from HTML. Removes nav, footer, script, style, cookie banners."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    # Cookie / consent banners (common class and id patterns)
    for selector in [
        "[id*='cookie']", "[class*='cookie']", "[id*='consent']", "[class*='consent']",
        "[id*='banner']", "[class*='banner']", "[id*='gdpr']", "[class*='gdpr']",
    ]:
        for el in soup.select(selector):
            el.decompose()
    title = ""
    title_tag = soup.find("title")
    if title_tag:
        title = title_tag.get_text(strip=True)
    if not title:
        h1 = soup.find("h1")
        if h1:
            title = h1.get_text(strip=True)
    body = soup.find("body") or soup
    text = body.get_text(separator="\n\n", strip=True)
    # Drop repeated blocks (same line many times)
    lines = text.split("\n")
    seen: dict[str, int] = {}
    deduped = []
    for line in lines:
        key = line.strip()[:80] if line.strip() else ""
        if key and len(key) > 20:
            seen[key] = seen.get(key, 0) + 1
            if seen[key] <= 2:
                deduped.append(line)
        else:
            deduped.append(line)
    text = "\n".join(deduped)
    return title or url, text


def _is_js_only_page(text: str) -> bool:
    """Detect pages that require JavaScript to render (SPAs, React apps, etc.)."""
    js_only_signals = [
        "you need to enable javascript",
        "javascript is required",
        "please enable javascript",
        "this app requires javascript",
        "noscript",
    ]
    lower = text.lower().strip()
    if len(lower) < 200:  # Very short content is likely a loading placeholder
        for signal in js_only_signals:
            if signal in lower:
                return True
    return False


def _get_same_domain_links(html: str, base_url: str) -> list[str]:
    """Extract links from same domain."""
    soup = BeautifulSoup(html, "html.parser")
    base_domain = urlparse(base_url).netloc
    links = set()
    for a in soup.find_all("a", href=True):
        href = a["href"]
        full_url = urljoin(base_url, href)
        parsed = urlparse(full_url)
        if parsed.netloc == base_domain and parsed.scheme in ("http", "https"):
            frag = full_url.split("#")[0]
            if frag and frag not in links:
                links.add(frag)
    return list(links)


def run_website_ingestion(source_id: str) -> None:
    """Crawl website and ingest into vector store. Used by API (thread) and Celery task."""
    with Session(engine) as session:
        source = session.get(Source, source_id)
        if not source or source.type != "website":
            return
        config = source.config or {}
        url = config.get("url", "")
        if not url:
            source.status = "failed"
            source.status_message = "Missing URL in config"
            session.commit()
            return
        source.status = "processing"
        session.commit()

    depth = int(config.get("depth", 2))
    base_domain = urlparse(url).netloc

    visited = set()
    to_visit = [(url, 0)]

    with Session(engine) as session:
        # Delete existing documents/chunks for this source
        existing_docs = session.exec(select(Document).where(Document.source_id == source_id)).all()
        chunk_ids_to_delete = []
        for doc in existing_docs:
            chunks = list(session.exec(select(Chunk).where(Chunk.document_id == doc.id)))
            for c in chunks:
                chunk_ids_to_delete.append(c.id)
                session.delete(c)
            session.delete(doc)
        session.commit()
        
        # Delete from ChromaDB
        if chunk_ids_to_delete:
            source = session.get(Source, source_id)
            if source:
                delete_chunks_from_chroma(source.org_id, chunk_ids_to_delete)

    while to_visit:
        current_url, d = to_visit.pop(0)
        if current_url in visited or d > depth:
            continue
        visited.add(current_url)

        try:
            with httpx.Client(follow_redirects=True, timeout=30) as client:
                resp = client.get(current_url)
                resp.raise_for_status()
                html = resp.text
        except Exception as e:
            continue

        title, text = _extract_readable_text(html, current_url)
        if not text.strip():
            continue

        # Skip JavaScript-only pages (SPAs that need a browser to render)
        if _is_js_only_page(text):
            continue

        chunks = chunk_text(text, min_tokens=500, max_tokens=800, overlap_tokens=100)

        with Session(engine) as session:
            doc = Document(
                source_id=source_id,
                url=current_url,
                title=title,
                content=text,
                doc_metadata={"headings": []},
            )
            session.add(doc)
            session.commit()
            session.refresh(doc)

            source = session.get(Source, source_id)
            org_id = source.org_id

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
                    chunk_metadata={"url": current_url, "title": title, "headings": []},
                )
                session.add(chunk)
                session.flush()  # Get the chunk ID assigned
                chroma_batch.append({
                    "id": chunk.id,
                    "embedding": emb,
                    "document": chunk_content,
                    "metadata": {"document_id": doc.id, "url": current_url, "title": title, "chunk_index": i},
                })
            session.commit()

            # Store embeddings in ChromaDB
            if chroma_batch:
                try:
                    add_chunks_to_chroma(org_id, chroma_batch)
                except Exception:
                    pass

        if d < depth:
            for link in _get_same_domain_links(html, current_url):
                if link not in visited:
                    to_visit.append((link, d + 1))

    with Session(engine) as session:
        source = session.get(Source, source_id)
        if source:
            source.status = "ready"
            source.status_message = None
            session.commit()


@celery_app.task(bind=True, max_retries=3)
def ingest_website_source(self, source_id: str):
    """Celery task: run website ingestion (for when a worker is deployed)."""
    try:
        run_website_ingestion(source_id)
    except Exception as exc:
        raise self.retry(exc=exc, countdown=5)


def run_faq_ingestion(source_id: str) -> None:
    """Ingest FAQ source (Q/A items) into vector store. Used by API (thread) and Celery task."""
    with Session(engine) as session:
        source = session.get(Source, source_id)
        if not source or source.type != "faq":
            return
        config = source.config or {}
        items = config.get("items", [])
        if not items:
            source.status = "ready"
            session.commit()
            return

        try:
            source.status = "processing"
            session.commit()
        except Exception:
            session.rollback()
            raise

        org_id = source.org_id

        # Delete existing
        existing_docs = session.exec(select(Document).where(Document.source_id == source_id)).all()
        chunk_ids_to_delete = []
        for doc in existing_docs:
            for c in session.exec(select(Chunk).where(Chunk.document_id == doc.id)):
                chunk_ids_to_delete.append(c.id)
                session.delete(c)
            session.delete(doc)
        session.commit()
        
        # Delete from ChromaDB
        if chunk_ids_to_delete:
            delete_chunks_from_chroma(org_id, chunk_ids_to_delete)

    for idx, item in enumerate(items):
        q = item.get("question", "")
        a = item.get("answer", "")
        if not q and not a:
            continue
        text = f"Q: {q}\n\nA: {a}" if q and a else (q or a)
        chunks = chunk_text(text, min_tokens=500, max_tokens=800, overlap_tokens=100)
        if not chunks:
            chunks = [text[:2000]]

        with Session(engine) as session:
            doc = Document(
                source_id=source_id,
                url=None,
                title=q[:200] if q else f"FAQ #{idx+1}",
                content=text,
                doc_metadata={"type": "faq", "question": q},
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
                    chunk_metadata={"url": None, "title": q[:200], "headings": [], "type": "faq"},
                )
                session.add(chunk)
                session.flush()  # Get the chunk ID assigned
                chroma_batch.append({
                    "id": chunk.id,
                    "embedding": emb,
                    "document": chunk_content,
                    "metadata": {"document_id": doc.id, "url": "", "title": q[:200], "chunk_index": i, "type": "faq"},
                })
            session.commit()

            # Store embeddings in ChromaDB
            if chroma_batch:
                try:
                    add_chunks_to_chroma(org_id, chroma_batch)
                except Exception:
                    pass

    with Session(engine) as session:
        source = session.get(Source, source_id)
        if source:
            source.status = "ready"
            source.status_message = None
            session.commit()


@celery_app.task
def ingest_faq_source(source_id: str):
    """Celery task: run FAQ ingestion (for when a worker is deployed)."""
    run_faq_ingestion(source_id)
