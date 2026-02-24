"""Simple in-memory rate limiting per org (MVP)."""

from collections import defaultdict
from time import time

# org_id -> list of timestamps in last minute
_requests: dict[str, list[float]] = defaultdict(list)


def check_rate_limit(org_id: str, limit_per_minute: int = 60) -> bool:
    """Return True if under limit, False if over."""
    now = time()
    cutoff = now - 60
    timestamps = _requests[org_id]
    # Purge old
    timestamps[:] = [t for t in timestamps if t > cutoff]
    if len(timestamps) >= limit_per_minute:
        return False
    timestamps.append(now)
    return True
