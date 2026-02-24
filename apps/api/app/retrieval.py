"""Vector retrieval for RAG using ChromaDB."""

from sqlmodel import Session, select
from app.models import Chunk, Document
from app.embeddings import get_embedding
from app.chromadb_client import query_chunks_from_chroma

# Distance threshold: ChromaDB L2 distances for normalized embeddings range 0–2.
# 1.5 keeps chunks with cosine similarity > ~0.125, which is broad enough to
# capture semantically related content without pulling in entirely unrelated noise.
DISTANCE_THRESHOLD = 1.5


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

    # Filter out low-relevance results by distance threshold
    relevant = [r for r in chroma_results if r.get("distance") is None or r["distance"] < DISTANCE_THRESHOLD]
    if not relevant:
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
            results.append({
                "chunk_id": chunk.id,
                "content": chroma_chunk["content"],
                "metadata": meta,
                "chunk_index": chunk.chunk_index,
                "source_title": doc.title or "Untitled",
                "url": meta.get("url") or doc.url,
            })

    return results
