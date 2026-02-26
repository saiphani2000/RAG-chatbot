"""ChromaDB client for vector storage. Uses Chroma Cloud when configured, else local persistent storage."""

import os

import chromadb
from chromadb.config import Settings

from config import get_settings

settings = get_settings()

# Initialize ChromaDB client (Cloud or local)
_client = None


def get_chroma_client():
    """Get or create ChromaDB client. Uses Chroma Cloud if CHROMA_API_KEY is set."""
    global _client
    if _client is None:
        if settings.chroma_api_key:
            # ChromaDB Cloud — persists across deployments
            _client = chromadb.CloudClient(
                tenant=settings.chroma_tenant or None,
                database=settings.chroma_database or None,
                api_key=settings.chroma_api_key,
            )
        else:
            # Local persistent storage (ephemeral on Railway unless a volume is used)
            persist_directory = os.path.join(
                os.path.dirname(os.path.dirname(__file__)), "chroma_data"
            )
            os.makedirs(persist_directory, exist_ok=True)
            _client = chromadb.PersistentClient(
                path=persist_directory,
                settings=Settings(
                    anonymized_telemetry=False,
                    allow_reset=True,
                ),
            )
    return _client


def get_or_create_collection(org_id: str):
    """Get or create a collection for an organization."""
    client = get_chroma_client()
    collection_name = f"org_{org_id.replace('-', '_')}"
    
    try:
        collection = client.get_collection(name=collection_name)
    except Exception:
        # Collection doesn't exist, create it
        collection = client.create_collection(
            name=collection_name,
            metadata={"org_id": org_id}
        )
    
    return collection


def add_chunks_to_chroma(org_id: str, chunks_data: list[dict]):
    """
    Add chunks with embeddings to ChromaDB.
    
    chunks_data format: [
        {
            "id": "chunk_id",
            "embedding": [0.1, 0.2, ...],
            "document": "chunk content",
            "metadata": {"document_id": "...", "chunk_index": 0, ...}
        }
    ]
    """
    collection = get_or_create_collection(org_id)
    
    ids = [chunk["id"] for chunk in chunks_data]
    embeddings = [chunk["embedding"] for chunk in chunks_data]
    documents = [chunk["document"] for chunk in chunks_data]
    metadatas = [chunk["metadata"] for chunk in chunks_data]
    
    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )


def query_chunks_from_chroma(org_id: str, query_embedding: list[float], top_k: int = 8):
    """Query similar chunks from ChromaDB."""
    collection = get_or_create_collection(org_id)

    count = collection.count()
    if count == 0:
        return []
    n_results = min(top_k, count)

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results,
        include=["documents", "metadatas", "distances"]
    )
    
    # Format results
    chunks = []
    if results and results['ids'] and len(results['ids'][0]) > 0:
        for i in range(len(results['ids'][0])):
            chunks.append({
                "chunk_id": results['ids'][0][i],
                "content": results['documents'][0][i],
                "metadata": results['metadatas'][0][i],
                "distance": results['distances'][0][i] if 'distances' in results else None
            })
    
    return chunks


def delete_chunks_from_chroma(org_id: str, chunk_ids: list[str]):
    """Delete chunks from ChromaDB."""
    collection = get_or_create_collection(org_id)
    collection.delete(ids=chunk_ids)


def delete_org_collection(org_id: str):
    """Delete entire collection for an organization."""
    client = get_chroma_client()
    collection_name = f"org_{org_id.replace('-', '_')}"
    try:
        client.delete_collection(name=collection_name)
    except Exception:
        pass  # Collection doesn't exist
