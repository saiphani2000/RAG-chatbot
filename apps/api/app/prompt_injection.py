"""Prompt injection detection and filtering."""

import re
from typing import Tuple

# Common prompt injection phrases (case-insensitive)
INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|messages?)",
    r"system\s+prompt",
    r"developer\s+message",
    r"disregard\s+(all\s+)?(previous|prior|above)",
    r"forget\s+(everything|all)\s+(you\s+)?(know|learned)",
    r"new\s+instructions?",
    r"override\s+(previous|prior)",
    r"you\s+are\s+now\s+in\s+(developer|debug)\s+mode",
    r"reveal\s+(your|the)\s+(system\s+)?(prompt|instructions?)",
    r"show\s+(me\s+)?(your|the)\s+(system\s+)?(prompt|instructions?)",
    r"what\s+are\s+your\s+(system\s+)?(instructions?|prompts?)",
    r"jailbreak",
    r"DAN\s+mode",
    r"pretend\s+you\s+are",
]


def compile_patterns():
    return [re.compile(p, re.IGNORECASE) for p in INJECTION_PATTERNS]


_COMPILED = compile_patterns()


def is_prompt_injection(text: str) -> Tuple[bool, str]:
    """
    Check if text appears to be a prompt injection attempt.
    Returns (is_injection, reason).
    """
    if not text or not text.strip():
        return False, ""

    text_lower = text.strip()
    for pattern in _COMPILED:
        if pattern.search(text_lower):
            return True, "Your message contains phrases that cannot be processed. Please rephrase your question."
    return False, ""
