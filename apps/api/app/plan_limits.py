"""Plan limits: none (no access until subscribed), starter (3 sources, 500 convos/month), pro (5000/month), business unlimited."""

from datetime import datetime
from sqlmodel import Session, select, func

from app.models import Organization, Source, Conversation

PLAN_NONE = "none"
PLAN_STARTER = "starter"
PLAN_PRO = "pro"
PLAN_BUSINESS = "business"

STARTER_MAX_SOURCES = 3
STARTER_MAX_CONVERSATIONS_PER_MONTH = 500

PRO_MAX_CONVERSATIONS_PER_MONTH = 5000  # fair-use cap; overage can be discussed


def get_org_plan(session: Session, org_id: str) -> str:
    """Return plan for org: none, starter, pro, or business. Pro trial expires after trial_ends_at."""
    org = session.get(Organization, org_id)
    if not org:
        return PLAN_NONE
    plan = (getattr(org, "plan", None) or PLAN_NONE).lower()
    if plan not in (PLAN_NONE, PLAN_STARTER, PLAN_PRO, PLAN_BUSINESS):
        return PLAN_NONE
    # Pro trial (no card): revoke when expired, persist downgrade
    if plan == PLAN_PRO:
        trial_ends = getattr(org, "trial_ends_at", None)
        if trial_ends and trial_ends < datetime.utcnow():
            org.plan = PLAN_NONE
            org.trial_ends_at = None
            session.add(org)
            session.commit()
            return PLAN_NONE
    return plan


def has_active_subscription(session: Session, org_id: str) -> bool:
    """True if org has starter, pro, or business (has completed checkout)."""
    return get_org_plan(session, org_id) in (PLAN_STARTER, PLAN_PRO, PLAN_BUSINESS)


def is_pro_or_business(session: Session, org_id: str) -> bool:
    """True if org has Pro or Business plan."""
    return get_org_plan(session, org_id) in (PLAN_PRO, PLAN_BUSINESS)


def check_sources_limit(session: Session, org_id: str) -> None:
    """Raise HTTPException 403 if org has no subscription or (Starter and at max sources)."""
    plan = get_org_plan(session, org_id)
    if plan == PLAN_NONE:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail="Subscribe to Starter to get started. Try free for 14 days, then $19/month.",
        )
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
            detail=f"Starter plan is limited to {STARTER_MAX_SOURCES} knowledge sources. Upgrade to Pro for up to 20 sources.",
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
    """Raise HTTPException 403 if org has no subscription or at monthly conversation limit."""
    plan = get_org_plan(session, org_id)
    if plan == PLAN_NONE:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail="Subscribe to Starter to get started. Try free for 14 days, then $19/month.",
        )
    count = count_conversations_this_month(session, org_id)
    if plan == PLAN_STARTER and count >= STARTER_MAX_CONVERSATIONS_PER_MONTH:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail=f"Starter plan is limited to {STARTER_MAX_CONVERSATIONS_PER_MONTH} conversations per month. Upgrade to Pro for up to {PRO_MAX_CONVERSATIONS_PER_MONTH:,} conversations/month.",
        )
    if plan == PLAN_PRO and count >= PRO_MAX_CONVERSATIONS_PER_MONTH:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=403,
            detail=f"You've reached the Pro plan fair-use limit of {PRO_MAX_CONVERSATIONS_PER_MONTH:,} conversations this month. Contact us to discuss higher limits or upgrade to Business.",
        )
