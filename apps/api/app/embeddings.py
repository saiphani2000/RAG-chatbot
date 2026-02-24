"""OpenAI embeddings for chunks."""

from openai import OpenAI
from config import get_settings

settings = get_settings()
client = OpenAI(api_key=settings.openai_api_key) if settings.openai_api_key else None


def get_embedding(text: str) -> list[float]:
    """Get embedding vector for text."""
    if not client:
        raise ValueError("OpenAI API key not configured")
    response = client.embeddings.create(
        model="text-embedding-3-small",
        input=text,
    )
    return response.data[0].embedding
