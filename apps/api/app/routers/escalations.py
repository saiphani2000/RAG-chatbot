"""Escalations API."""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.database import get_session
from app.models import Escalation
from app.plan_limits import has_active_subscription

router = APIRouter(prefix="/escalations", tags=["escalations"])


get_session_dep = get_session


@router.get("")
def list_escalations(org_id: str, status: str | None = None, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to view escalations.")
    q = select(Escalation).where(Escalation.org_id == org_id)
    if status:
        q = q.where(Escalation.status == status)
    q = q.order_by(Escalation.created_at.desc())
    escs = list(session.exec(q))
    return [
        {
            "id": e.id,
            "conversation_id": e.conversation_id,
            "reason": e.reason,
            "status": e.status,
            "conversation_summary": e.conversation_summary,
            "user_contact": e.user_contact,
            "claimed_by": getattr(e, "claimed_by", None),
            "priority": getattr(e, "priority", "normal"),
            "created_at": e.created_at.isoformat(),
            "updated_at": e.updated_at.isoformat(),
        }
        for e in escs
    ]


@router.patch("/{escalation_id}")
def update_escalation(
    escalation_id: str,
    org_id: str,
    status: str | None = None,
    claimed_by: str | None = None,
    priority: str | None = None,
    session: Session = Depends(get_session_dep),
):
    """Update escalation via query params: status, claimed_by, priority."""
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to update escalations.")
    esc = session.get(Escalation, escalation_id)
    if not esc or esc.org_id != org_id:
        raise HTTPException(status_code=404, detail="Escalation not found")
    if status is not None:
        esc.status = status
    if claimed_by is not None:
        esc.claimed_by = claimed_by.strip() or None
    if priority is not None and priority in ("normal", "urgent"):
        esc.priority = priority
    esc.updated_at = datetime.utcnow()
    session.add(esc)
    session.commit()
    session.refresh(esc)
    return {
        "id": esc.id,
        "status": esc.status,
        "claimed_by": getattr(esc, "claimed_by", None),
        "priority": getattr(esc, "priority", "normal"),
    }
