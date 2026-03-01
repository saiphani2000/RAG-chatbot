"""Vector retrieval for RAG using ChromaDB."""

import logging
from sqlmodel import Session, select
from app.models import Chunk, Document
from app.embeddings import get_embedding
from app.chromadb_client import query_chunks_from_chroma

logger = logging.getLogger(__name__)

# Distance threshold: ChromaDB L2 distances for normalized embeddings range 0–2.
# 2.0 is permissive so we don't over-filter; we still return top-k by similarity.
# If all results are above this, we still return the top ones so the model has context.
DISTANCE_THRESHOLD = 2.0

# When best retrieval distance is above this, we show confidence-gated message ("I might be missing that...").
# L2 distance: lower = more similar. 1.6 = relaxed so generic queries (e.g. "What can you help with?") reach the LLM.
LOW_CONFIDENCE_DISTANCE = 1.6


def retrieve_chunks(
    session: Session,
    org_id: str,
    query: str,
    top_k: int = 8,
) -> list[dict]:
    """Retrieve top-k chunks by vector similarity from ChromaDB, filtered by org_id."""
    try:
        embedding = get_embedding(query)
    except Exception:
        return []

    # Query ChromaDB for similar chunks
    chroma_results = query_chunks_from_chroma(org_id, embedding, top_k)

    if not chroma_results:
        return []

    # Filter out very high-distance results; if none pass, still use top results so model has context
    relevant = [r for r in chroma_results if r.get("distance") is None or r["distance"] < DISTANCE_THRESHOLD]
    if not relevant:
        relevant = chroma_results[:top_k]
    if not relevant:
        logger.info("retrieve_chunks: no chunks for org_id=%s (chroma returned %d)", org_id, len(chroma_results))
        return []

    # Get chunk IDs from ChromaDB results
    chunk_ids = [r["chunk_id"] for r in relevant]

    # Fetch chunk and document metadata from Postgres
    stmt = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Chunk.id.in_(chunk_ids))
    )
    rows = session.exec(stmt).all()

    # Create lookup dict for Postgres data
    chunk_doc_lookup = {chunk.id: (chunk, doc) for chunk, doc in rows}

    # Combine ChromaDB results with Postgres metadata
    results = []
    for chroma_chunk in relevant:
        chunk_id = chroma_chunk["chunk_id"]
        if chunk_id in chunk_doc_lookup:
            chunk, doc = chunk_doc_lookup[chunk_id]
            meta = chroma_chunk.get("metadata", {}) or chunk.chunk_metadata or {}
            dist = chroma_chunk.get("distance")
            results.append({
                "chunk_id": chunk.id,
                "content": chroma_chunk["content"],
                "metadata": meta,
                "chunk_index": chunk.chunk_index,
                "source_title": doc.title or "Untitled",
                "url": meta.get("url") or doc.url,
                "distance": dist,
            })

    return results
