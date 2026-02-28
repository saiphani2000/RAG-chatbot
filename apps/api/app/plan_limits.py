"""Plan limits: starter (3 sources, 500 convos/month), pro/business unlimited."""

from datetime import datetime
from sqlmodel import Session, select, func

from app.models import Organization, Source, Conversation

PLAN_STARTER = "starter"
PLAN_PRO = "pro"
PLAN_BUSINESS = "business"

STARTER_MAX_SOURCES = 3
STARTER_MAX_CONVERSATIONS_PER_MONTH = 500


def get_org_plan(session: Session, org_id: str) -> str:
    """Return plan for org: starter, pro, or business. Default starter."""
    org = session.get(Organization, org_id)
    if not org:
        return PLAN_STARTER
    plan = (getattr(org, "plan", None) or "starter").lower()
    if plan not in (PLAN_STARTER, PLAN_PRO, PLAN_BUSINESS):
        return PLAN_STARTER
    return plan


def is_pro_or_business(session: Session, org_id: str) -> bool:
    """True if org has Pro or Business plan."""
    return get_org_plan(session, org_id) in (PLAN_PRO, PLAN_BUSINESS)


def check_sources_limit(session: Session, org_id: str) -> None:
    """Raise HTTPException 403 if org is on Starter and already at max sources."""
    if is_pro_or_business(session, org_id):
        return
    row = session.exec(
        select(func.count()).select_from(Source).where(Source.org_id == org_id)
    ).one()
    count = row[0] if isinstance(row, (tuple, list)) else row
    if count >= STARTER_MAX_SOURCES:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail=f"Starter plan is limited to {STARTER_MAX_SOURCES} knowledge sources. Upgrade to Pro for unlimited sources.",
        )


def count_conversations_this_month(session: Session, org_id: str) -> int:
    """Count conversations created this calendar month for org."""
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    row = session.exec(
        select(func.count()).select_from(Conversation).where(
            Conversation.org_id == org_id,
            Conversation.created_at >= first_of_month,
        )
    ).one()
    return row[0] if isinstance(row, (tuple, list)) else row


def check_conversations_limit(session: Session, org_id: str) -> None:
    """Raise HTTPException 403 if org is on Starter and at monthly conversation limit."""
    if is_pro_or_business(session, org_id):
        return
    count = count_conversations_this_month(session, org_id)
    if count >= STARTER_MAX_CONVERSATIONS_PER_MONTH:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail=f"Starter plan is limited to {STARTER_MAX_CONVERSATIONS_PER_MONTH} conversations per month. Upgrade to Pro for unlimited conversations.",
        )
