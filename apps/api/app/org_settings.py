"""Org-level settings (answer mode, domain allowlist, retention). Stored as Integration type org_settings."""

from __future__ import annotations

from typing import Any

from sqlmodel import Session, select

from app.models import Integration


def get_org_settings(session: Session, org_id: str) -> dict[str, Any]:
    """
    Return org settings from Integration type 'org_settings'.
    Defaults: answer_mode=flexible, allowed_origins=[], conversation_retention_days=0 (keep forever).
    """
    row = session.exec(
        select(Integration).where(
            Integration.org_id == org_id,
            Integration.type == "org_settings",
        )
    ).first()
    config = (row.config or {}) if row else {}
    return {
        "answer_mode": config.get("answer_mode") or "flexible",  # strict | flexible
        "allowed_origins": config.get("allowed_origins") or [],   # list of allowed origins for widget
        "conversation_retention_days": int(config.get("conversation_retention_days") or 0),  # 0 = keep forever
    }
