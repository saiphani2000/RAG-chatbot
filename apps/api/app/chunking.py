"""Text chunking utilities for RAG ingestion."""

import tiktoken
from typing import List


def count_tokens(text: str, model: str = "gpt-4") -> int:
    """Count tokens in text."""
    try:
        enc = tiktoken.encoding_for_model(model)
    except KeyError:
        enc = tiktoken.get_encoding("cl100k_base")
    return len(enc.encode(text))


def chunk_text(
    text: str,
    min_tokens: int = 500,
    max_tokens: int = 800,
    overlap_tokens: int = 100,
) -> List[str]:
    """Split text into chunks of 500-800 tokens with overlap."""
    if not text.strip():
        return []

    try:
        enc = tiktoken.encoding_for_model("gpt-4")
    except KeyError:
        enc = tiktoken.get_encoding("cl100k_base")

    tokens = enc.encode(text)
    chunks = []
    start = 0

    while start < len(tokens):
        end = min(start + max_tokens, len(tokens))
        chunk_tokens = tokens[start:end]
        chunk_text = enc.decode(chunk_tokens)

        # Try to break at sentence boundary if we're in the overlap zone
        if end < len(tokens) and overlap_tokens > 0:
            # Look for last sentence end in the overlap region
            overlap_start = max(0, len(chunk_tokens) - overlap_tokens)
            search_region = chunk_text[overlap_start:]
            last_period = search_region.rfind(". ")
            last_newline = search_region.rfind("\n")
            break_point = max(last_period + 1, last_newline + 1) if last_period >= 0 or last_newline >= 0 else -1
            if break_point > 0:
                actual_break = overlap_start + break_point
                chunk_text = chunk_text[:actual_break].strip()
                chunk_tokens = enc.encode(chunk_text)
                end = start + len(chunk_tokens)

        if chunk_text.strip():
            chunks.append(chunk_text.strip())

        start = end - overlap_tokens if end < len(tokens) else len(tokens)

    return chunks
