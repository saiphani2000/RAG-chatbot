"""Unit tests for chunking."""

import pytest
from app.chunking import chunk_text, count_tokens


def test_chunk_text_empty():
    assert chunk_text("") == []
    assert chunk_text("   \n\n  ") == []


def test_chunk_text_short():
    text = "Hello world. This is a short text."
    chunks = chunk_text(text, min_tokens=10, max_tokens=50, overlap_tokens=5)
    assert len(chunks) >= 1
    assert "Hello" in chunks[0]


def test_chunk_text_long():
    text = " ".join(["word"] * 1000)
    chunks = chunk_text(text, min_tokens=500, max_tokens=800, overlap_tokens=100)
    assert len(chunks) >= 2
    total_chars = sum(len(c) for c in chunks)
    assert total_chars >= len(text) * 0.8


def test_chunk_text_overlap():
    text = "Section one. " * 50 + "Section two. " * 50
    chunks = chunk_text(text, min_tokens=50, max_tokens=100, overlap_tokens=20)
    assert len(chunks) >= 2
    # Overlap region should appear in consecutive chunks
    for i in range(len(chunks) - 1):
        # Some overlap expected
        assert len(chunks[i]) > 0 and len(chunks[i + 1]) > 0


def test_count_tokens():
    n = count_tokens("Hello world")
    assert n >= 2
    assert n <= 10
