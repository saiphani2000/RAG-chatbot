"""Billing: Stripe Checkout, Customer Portal, and webhooks."""

import logging
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from fastapi.responses import JSONResponse
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional

import stripe
from config import get_settings
from app.database import get_session
from app.models import Organization
from app.plan_limits import PLAN_PRO, PLAN_STARTER, PLAN_NONE

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/billing", tags=["billing"])
get_session_dep = get_session
settings = get_settings()

if settings.stripe_secret_key:
    stripe.api_key = settings.stripe_secret_key


class CreateCheckoutRequest(BaseModel):
    org_id: str
    price_id: Optional[str] = None
    plan: Optional[str] = None  # starter | pro_monthly | pro_annual
    success_url: str
    cancel_url: str
    customer_email: Optional[str] = None


class CreatePortalRequest(BaseModel):
    org_id: str
    return_url: str


class StartProTrialRequest(BaseModel):
    org_id: str


def _price_id_to_plan(price_id: str | None) -> str:
    """Map Stripe price ID to plan name."""
    if not price_id:
        return PLAN_STARTER
    if price_id == settings.stripe_price_starter:
        return PLAN_STARTER
    if price_id in (settings.stripe_price_pro_monthly, settings.stripe_price_pro_annual):
        return PLAN_PRO
    return PLAN_STARTER


@router.post("/create-checkout-session")
def create_checkout_session(
    req: CreateCheckoutRequest,
    session: Session = Depends(get_session_dep),
):
    """Create a Stripe Checkout session for subscribing to Starter or Pro. Links subscription to org via client_reference_id."""
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=503, detail="Billing is not configured")
    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    price_id = req.price_id
    if not price_id and req.plan:
        if req.plan == "starter" and settings.stripe_price_starter:
            price_id = settings.stripe_price_starter
        elif req.plan == "pro_monthly" and settings.stripe_price_pro_monthly:
            price_id = settings.stripe_price_pro_monthly
        elif req.plan == "pro_annual" and settings.stripe_price_pro_annual:
            price_id = settings.stripe_price_pro_annual
    if not price_id:
        raise HTTPException(
            status_code=400,
            detail="Provide price_id or plan (starter / pro_monthly / pro_annual). Configure STRIPE_PRICE_STARTER, STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PRO_ANNUAL.",
        )

    try:
        kwargs: dict = {
            "mode": "subscription",
            "line_items": [{"price": price_id, "quantity": 1}],
            "success_url": req.success_url,
            "cancel_url": req.cancel_url,
            "client_reference_id": req.org_id,
            "metadata": {"org_id": req.org_id},
        }
        # 14-day free trial for Starter
        if req.plan == "starter" or price_id == settings.stripe_price_starter:
            kwargs["subscription_data"] = {"trial_period_days": 14}
        if getattr(org, "stripe_customer_id", None):
            kwargs["customer"] = org.stripe_customer_id
        elif req.customer_email:
            kwargs["customer_email"] = req.customer_email.strip()
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide customer_email or ensure org has a Stripe customer (visit Billing first).",
            )
        checkout = stripe.checkout.Session.create(**kwargs)
        return {"url": checkout.url, "session_id": checkout.id}
    except stripe.error.StripeError as e:
        logger.exception("Stripe checkout error: %s", e)
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/start-pro-trial")
def start_pro_trial(
    req: StartProTrialRequest,
    session: Session = Depends(get_session_dep),
):
    """Start 14-day Pro trial (no card). Only for orgs with plan 'none'."""
    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    plan = (getattr(org, "plan", "none") or "none").lower()
    if plan != "none":
        raise HTTPException(
            status_code=400,
            detail="Pro trial is only for new accounts. You already have a plan.",
        )
    org.plan = PLAN_PRO
    org.trial_ends_at = datetime.utcnow() + timedelta(days=14)
    session.add(org)
    session.commit()
    logger.info("Started Pro trial for org %s until %s", req.org_id, org.trial_ends_at)
    return {"plan": "pro", "trial_ends_at": org.trial_ends_at.isoformat()}


@router.post("/create-portal-session")
def create_portal_session(
    req: CreatePortalRequest,
    session_db: Session = Depends(get_session_dep),
):
    """Create a Stripe Customer Billing Portal session. Creates Stripe customer for org if needed."""
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=503, detail="Billing is not configured")
    org = session_db.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    customer_id = getattr(org, "stripe_customer_id", None)
    if not customer_id:
        try:
            customer = stripe.Customer.create(
                metadata={"org_id": req.org_id},
                description=f"SupportCopilot org {req.org_id}",
            )
            customer_id = customer.id
            org.stripe_customer_id = customer_id
            session_db.add(org)
            session_db.commit()
        except stripe.error.StripeError as e:
            logger.exception("Stripe customer create error: %s", e)
            raise HTTPException(status_code=400, detail=str(e))

    try:
        portal = stripe.billing_portal.Session.create(
            customer=customer_id,
            return_url=req.return_url,
        )
        return {"url": portal.url}
    except stripe.error.StripeError as e:
        logger.exception("Stripe portal error: %s", e)
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: Optional[str] = Header(None, alias="Stripe-Signature"),
    session_db: Session = Depends(get_session_dep),
):
    """Handle Stripe webhooks: subscription created/updated/deleted → update org plan."""
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=503, detail="Webhook secret not configured")
    payload = await request.body()
    if not stripe_signature:
        raise HTTPException(status_code=400, detail="Missing Stripe-Signature")
    try:
        event = stripe.Webhook.construct_event(
            payload, stripe_signature, settings.stripe_webhook_secret
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.SignatureVerificationError as e:
        raise HTTPException(status_code=400, detail="Invalid signature")

    if event.type == "checkout.session.completed":
        sess = event.data.object
        org_id = sess.get("client_reference_id") or (sess.get("metadata") or {}).get("org_id")
        if not org_id:
            logger.warning("Webhook checkout.session.completed missing org_id")
            return JSONResponse(content={"received": True})
        org = session_db.get(Organization, org_id)
        if org:
            org.stripe_customer_id = sess.get("customer") or getattr(org, "stripe_customer_id", None)
            # Clear trial when they checkout (paid subscription)
            org.trial_ends_at = None
            # Determine plan from subscription price
            sub_id = sess.get("subscription")
            if sub_id:
                try:
                    sub = stripe.Subscription.retrieve(sub_id)
                    items = sub.get("items", {}).get("data", [])
                    price_id = items[0]["price"]["id"] if items else None
                    org.plan = _price_id_to_plan(price_id)
                except stripe.error.StripeError:
                    org.plan = PLAN_PRO  # fallback for Pro checkout
            else:
                org.plan = PLAN_PRO
            session_db.add(org)
            session_db.commit()
            logger.info("Updated org %s to plan %s after checkout", org_id, org.plan)

    elif event.type == "customer.subscription.updated":
        sub = event.data.object
        customer_id = sub.get("customer")
        if sub.get("status") not in ("active", "trialing"):
            plan = PLAN_NONE
        else:
            items = sub.get("items", {}).get("data", [])
            price_id = items[0]["price"]["id"] if items else None
            plan = _price_id_to_plan(price_id)
        orgs = list(session_db.exec(
            select(Organization).where(Organization.stripe_customer_id == customer_id)
        ))
        for org in orgs:
            org.plan = plan
            org.trial_ends_at = None  # Paid subscription, no trial
            session_db.add(org)
        session_db.commit()
        if orgs:
            logger.info("Updated %d org(s) to plan %s after subscription.updated", len(orgs), plan)

    elif event.type == "customer.subscription.deleted":
        sub = event.data.object
        customer_id = sub.get("customer")
        orgs = list(session_db.exec(
            select(Organization).where(Organization.stripe_customer_id == customer_id)
        ))
        for org in orgs:
            org.plan = PLAN_NONE
            org.trial_ends_at = None
            session_db.add(org)
        session_db.commit()
        if orgs:
            logger.info("Downgraded %d org(s) to none after subscription.deleted", len(orgs))

    return JSONResponse(content={"received": True})
