"""Escalations API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.database import get_session
from app.models import Escalation

router = APIRouter(prefix="/escalations", tags=["escalations"])


get_session_dep = get_session


@router.get("")
def list_escalations(org_id: str, status: str | None = None, session: Session = Depends(get_session_dep)):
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
            "created_at": e.created_at.isoformat(),
        }
        for e in escs
    ]


@router.patch("/{escalation_id}")
def update_escalation(escalation_id: str, org_id: str, status: str, session: Session = Depends(get_session_dep)):
    esc = session.get(Escalation, escalation_id)
    if not esc or esc.org_id != org_id:
        raise HTTPException(status_code=404, detail="Escalation not found")
    esc.status = status
    session.add(esc)
    session.commit()
    return {"id": esc.id, "status": esc.status}
