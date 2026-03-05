"""Organizations API - create org, members, settings."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel

from app.database import get_session
from app.models import Organization, OrgMember, Integration
from app.plan_limits import is_pro_or_business, has_active_subscription, get_org_plan

router = APIRouter(prefix="/organizations", tags=["organizations"])


class CreateOrgRequest(BaseModel):
    name: str
    user_id: str


class UpdateOrgRequest(BaseModel):
    name: str | None = None


class AddIntegrationRequest(BaseModel):
    org_id: str
    type: str  # slack, smtp
    config: dict


get_session_dep = get_session


@router.post("")
def create_organization(req: CreateOrgRequest, session: Session = Depends(get_session_dep)):
    org = Organization(name=req.name)
    session.add(org)
    session.commit()
    session.refresh(org)
    member = OrgMember(org_id=org.id, user_id=req.user_id, role="owner")
    session.add(member)
    session.commit()
    return {"id": org.id, "name": org.name}


@router.get("/by-clerk/{clerk_org_id}")
def get_or_create_by_clerk(clerk_org_id: str, name: str = "My Org", user_id: str | None = None, session: Session = Depends(get_session_dep)):
    """Get or create org by Clerk organization ID."""
    existing = list(session.exec(
        select(Organization).where(Organization.clerk_org_id == clerk_org_id)
    ))
    if existing:
        org = existing[0]
        effective = get_org_plan(session, org.id)
        out = {"id": org.id, "name": org.name, "plan": effective}
        if effective == "pro" and getattr(org, "trial_ends_at", None):
            out["trial_ends_at"] = org.trial_ends_at.isoformat()
        return out
    org = Organization(clerk_org_id=clerk_org_id, name=name)
    session.add(org)
    session.commit()
    session.refresh(org)
    member = OrgMember(org_id=org.id, user_id=user_id or clerk_org_id, role="owner")
    session.add(member)
    session.commit()
    effective = get_org_plan(session, org.id)
    out = {"id": org.id, "name": org.name, "plan": effective}
    if effective == "pro" and getattr(org, "trial_ends_at", None):
        out["trial_ends_at"] = org.trial_ends_at.isoformat()
    return out


@router.get("/by-user/{user_id}")
def get_or_create_by_user(user_id: str, name: str = "My Org", session: Session = Depends(get_session_dep)):
    """Get or create org for user (when no Clerk org)."""
    existing = list(session.exec(
        select(OrgMember).where(OrgMember.user_id == user_id)
    ))
    if existing:
        org = session.get(Organization, existing[0].org_id)
        effective = get_org_plan(session, org.id)
        out = {"id": org.id, "name": org.name, "plan": effective}
        if effective == "pro" and getattr(org, "trial_ends_at", None):
            out["trial_ends_at"] = org.trial_ends_at.isoformat()
        return out
    org = Organization(name=name)
    session.add(org)
    session.commit()
    session.refresh(org)
    member = OrgMember(org_id=org.id, user_id=user_id, role="owner")
    session.add(member)
    session.commit()
    effective = get_org_plan(session, org.id)
    out = {"id": org.id, "name": org.name, "plan": effective}
    if effective == "pro" and getattr(org, "trial_ends_at", None):
        out["trial_ends_at"] = org.trial_ends_at.isoformat()
    return out


@router.get("/{org_id}/widget-config")
def get_widget_config(org_id: str, session: Session = Depends(get_session_dep)):
    """
    Public endpoint for the embedded widget. No auth required.
    Returns whether to show the 'Powered by SupportCopilot' badge (Starter plan only).
    """
    plan = get_org_plan(session, org_id)
    return {"show_branding": plan == "starter"}


@router.get("/{org_id}")
def get_organization(org_id: str, session: Session = Depends(get_session_dep)):
    org = session.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    effective = get_org_plan(session, org_id)
    out = {
        "id": org.id,
        "name": org.name,
        "plan": effective,
        "trial_used": bool(getattr(org, "trial_used", False)),
    }
    if effective == "pro" and getattr(org, "trial_ends_at", None):
        out["trial_ends_at"] = org.trial_ends_at.isoformat()
    return out


@router.patch("/{org_id}")
def update_organization(org_id: str, req: UpdateOrgRequest, session: Session = Depends(get_session_dep)):
    org = session.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    if req.name is not None:
        org.name = req.name
    session.add(org)
    session.commit()
    return {"id": org.id, "name": org.name}


@router.post("/integrations")
def add_integration(req: AddIntegrationRequest, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, req.org_id):
        raise HTTPException(
            status_code=403,
            detail="Subscribe to Starter to get started. Enter your card for a 14-day free trial.",
        )
    # Pro/Business required for webhooks and org_settings (domain allowlist, retention)
    if req.type in ("webhook", "org_settings") and not is_pro_or_business(session, req.org_id):
        raise HTTPException(
            status_code=403,
            detail="Webhooks, domain allowlist, and data retention are available on Pro and Business plans. Upgrade in Billing.",
        )
    existing = list(session.exec(
        select(Integration).where(Integration.org_id == req.org_id, Integration.type == req.type)
    ))
    if existing:
        integration = existing[0]
        integration.config = req.config
    else:
        integration = Integration(org_id=req.org_id, type=req.type, config=req.config)
        session.add(integration)
    session.commit()
    session.refresh(integration)
    return {"id": integration.id, "type": integration.type}


@router.get("/{org_id}/integrations")
def list_integrations(org_id: str, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to view integrations.")
    integrations = list(session.exec(select(Integration).where(Integration.org_id == org_id)))
    return [{"id": i.id, "type": i.type, "config": i.config or {}} for i in integrations]
