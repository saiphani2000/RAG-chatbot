"""Intent-based escalation: detect refund, legal, etc. and auto-escalate."""

import re

# Phrases that suggest the user should talk to a human (refunds, legal, pricing exceptions, etc.)
AUTO_ESCALATE_PATTERNS = [
    r"\brefund\b",
    r"\brefunds\b",
    r"\bcancel\s+(my\s+)?(order|subscription|account)\b",
    r"\bcancellation\b",
    r"\blegal\b",
    r"\bprivacy\s+(policy|request|issue)\b",
    r"\bdata\s+protection\b",
    r"\bgdpr\b",
    r"\bpricing\s+exception\b",
    r"\bspeak\s+to\s+(a\s+)?(human|agent|person|representative)\b",
    r"\btalk\s+to\s+(a\s+)?(human|agent|person|representative)\b",
    r"\btransfer\s+to\s+(a\s+)?(human|agent)\b",
    r"\bconnect\s+me\s+to\s+(a\s+)?(human|agent)\b",
    r"\bhuman\s+support\b",
    r"\breal\s+person\b",
    r"\blive\s+agent\b",
    r"\bcomplaint\b",
    r"\bdispute\b",
]
_COMPILED = [re.compile(p, re.I) for p in AUTO_ESCALATE_PATTERNS]


def should_auto_escalate(user_message: str) -> tuple[bool, str]:
    """
    If the user message matches intent-based escalation (refund, legal, etc.),
    return (True, reason). Otherwise (False, "").
    """
    if not (user_message or user_message.strip()):
        return False, ""
    lower = user_message.strip().lower()
    for pat in _COMPILED:
        if pat.search(lower):
            # Map to a short reason for dashboard
            if "refund" in pat.pattern:
                return True, "Refund / cancellation request"
            if "cancel" in pat.pattern or "cancellation" in pat.pattern:
                return True, "Cancellation request"
            if "legal" in pat.pattern or "privacy" in pat.pattern or "gdpr" in pat.pattern or "data protection" in pat.pattern:
                return True, "Legal / privacy request"
            if "pricing" in pat.pattern:
                return True, "Pricing exception"
            if "complaint" in pat.pattern or "dispute" in pat.pattern:
                return True, "Complaint / dispute"
            return True, "User requested human / agent"
    return False, ""
