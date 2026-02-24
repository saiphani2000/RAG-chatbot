"""Dashboard overview API."""

from fastapi import APIRouter, Depends
from sqlmodel import Session, select, func

from app.database import get_session
from app.models import Source, Conversation, Escalation

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


get_session_dep = get_session


@router.get("/overview")
def get_overview(org_id: str, session: Session = Depends(get_session_dep)):
    sources = list(session.exec(select(Source).where(Source.org_id == org_id)))
    convs = list(session.exec(select(Conversation).where(Conversation.org_id == org_id)))
    escs = list(session.exec(select(Escalation).where(Escalation.org_id == org_id)))
    return {
        "sources_count": len(sources),
        "conversations_count": len(convs),
        "escalations_count": len(escs),
        "escalations_open": len([e for e in escs if e.status == "open"]),
    }
