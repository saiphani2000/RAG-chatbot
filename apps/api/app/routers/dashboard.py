"""Dashboard overview API."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from app.database import get_session
from app.models import Source, Conversation, Escalation
from app.plan_limits import has_active_subscription

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


get_session_dep = get_session


def _naive_utc(dt: datetime) -> datetime:
    """Ensure datetime is comparable; DB stores naive UTC."""
    if dt.tzinfo:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


@router.get("/overview")
def get_overview(org_id: str, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail="Subscribe to Starter or start Pro trial to view dashboard.",
        )
    sources = list(session.exec(select(Source).where(Source.org_id == org_id)))
    convs = list(session.exec(select(Conversation).where(Conversation.org_id == org_id)))
    escs = list(session.exec(select(Escalation).where(Escalation.org_id == org_id)))
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    escs_last_7d = [e for e in escs if _naive_utc(e.created_at) >= seven_days_ago]
    convs_last_7d = [c for c in convs if _naive_utc(c.created_at) >= seven_days_ago]
    return {
        "sources_count": len(sources),
        "conversations_count": len(convs),
        "escalations_count": len(escs),
        "escalations_open": len([e for e in escs if e.status == "open"]),
        "escalations_last_7d": len(escs_last_7d),
        "conversations_last_7d": len(convs_last_7d),
    }
