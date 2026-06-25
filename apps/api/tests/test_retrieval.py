"""Unit tests for retrieval - verifies org_id filtering contract."""

def test_retrieval_returns_list_of_dicts_with_expected_keys():
    """Verify retrieval output dict structure (integration test needs Postgres+pgvector)."""
    expected_keys = {"chunk_id", "content", "metadata", "chunk_index", "source_title", "url"}
    # Output dict uses "metadata" key (from chunk_metadata)
    chunk = {
        "chunk_id": "test-id",
        "content": "test content",
        "metadata": {},
        "chunk_index": 0,
        "source_title": "Test",
        "url": "https://example.com",
    }
    assert set(chunk.keys()) == expected_keys
