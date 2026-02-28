"""PII redaction for stored messages (credit cards, SSNs)."""

import re

# Simple patterns; redact matches to avoid storing raw PII
_CARD_PATTERN = re.compile(
    r"\b(?:\d{4}[\s\-]?){3}\d{4}\b"
)  # 16 digits with optional spaces/dashes
_SSN_PATTERN = re.compile(
    r"\b\d{3}[\s\-]?\d{2}[\s\-]?\d{4}\b"
)  # XXX-XX-XXXX


def redact_pii(text: str) -> str:
    """Replace credit card and SSN patterns with [REDACTED]. Returns modified text."""
    if not text or not text.strip():
        return text
    out = _CARD_PATTERN.sub("[CARD REDACTED]", text)
    out = _SSN_PATTERN.sub("[SSN REDACTED]", out)
    return out
