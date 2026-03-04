"""Billing: Stripe Checkout, Customer Portal, webhooks, cancel, and subscription status."""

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


class StripeModeMismatchError(Exception):
    """Raised when a Stripe ID (e.g. customer) exists in the other mode (test vs live)."""


def _is_stripe_mode_mismatch(exc: BaseException) -> bool:
    """True if Stripe error says the object exists in live mode but test key was used (or vice versa)."""
    msg = str(exc).lower()
    return (
        "similar object exists in live mode" in msg
        or "similar object exists in test mode" in msg
        or "but a test mode key was used" in msg
        or "but a live mode key was used" in msg
    )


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


class CancelSubscriptionRequest(BaseModel):
    org_id: str


class CancelTrialRequest(BaseModel):
    org_id: str


class VerifyCheckoutRequest(BaseModel):
    org_id: str
    session_id: str  # Stripe checkout session ID from success URL


def _ts(val) -> Optional[str]:
    """Safely convert a Stripe Unix timestamp to ISO string, or None."""
    try:
        if val is None:
            return None
        return datetime.utcfromtimestamp(int(val)).isoformat()
    except (TypeError, ValueError, AttributeError):
        return None


def _sget(obj, key, default=None):
    """Safely get a field from a Stripe object using .get() to avoid AttributeError in SDK v5+."""
    try:
        v = obj.get(key)
        return default if v is None else v
    except Exception:
        return default


def _price_id_to_plan(price_id: str | None) -> str:
    """Map Stripe price ID to plan name."""
    if not price_id:
        return PLAN_STARTER
    if price_id == settings.stripe_price_starter:
        return PLAN_STARTER
    if price_id in (settings.stripe_price_pro_monthly, settings.stripe_price_pro_annual):
        return PLAN_PRO
    return PLAN_STARTER


def _get_active_subscription(customer_id: str) -> Optional[object]:
    """Return the first active/trialing Stripe subscription for a customer, or None.
    Raises StripeModeMismatchError if the customer exists in the other Stripe mode (test vs live).
    """
    try:
        subs = stripe.Subscription.list(customer=customer_id, status="all", limit=10)
        for sub in subs.auto_paging_iter():
            if _sget(sub, "status") in ("active", "trialing", "past_due"):
                return sub
    except stripe.error.InvalidRequestError as e:
        if _is_stripe_mode_mismatch(e):
            raise StripeModeMismatchError(str(e)) from e
        logger.warning("Could not list subscriptions for customer %s: %s", customer_id, e)
    except stripe.error.StripeError as e:
        logger.warning("Could not list subscriptions for customer %s: %s", customer_id, e)
    return None


def _find_subscription_for_org(org: "Organization", db_session: "Session", org_id: str) -> Optional[object]:
    """
    Find the active Stripe subscription for an org using multiple strategies:
    1. By stripe_customer_id (fast path — most common after first successful sync)
    2. By subscription metadata['org_id'] (for subscriptions created after the metadata fix)
    3. By checkout session client_reference_id (for legacy checkouts with no metadata/customer saved)
    Saves stripe_customer_id back to DB whenever it's found, so future calls use Path 1.
    """
    customer_id = getattr(org, "stripe_customer_id", None)

    # Path 1: we have the Stripe customer ID
    if customer_id:
        try:
            sub = _get_active_subscription(customer_id)
            if sub:
                return sub
        except StripeModeMismatchError:
            # Stored customer was created in the other Stripe mode (test vs live). Clear and try other paths.
            logger.info("Clearing stripe_customer_id for org %s (Stripe mode mismatch)", org_id)
            org.stripe_customer_id = None
            db_session.add(org)
            db_session.commit()

    # Path 2: search by subscription metadata org_id
    try:
        results = stripe.Subscription.search(
            query=f"metadata['org_id']:'{org_id}'",
            limit=5,
        )
        for sub in results.data:
            if _sget(sub, "status") in ("active", "trialing", "past_due"):
                # Persist customer_id for future lookups
                customer = _sget(sub, "customer")
                if customer and not customer_id:
                    org.stripe_customer_id = customer
                    db_session.add(org)
                    db_session.commit()
                return sub
    except stripe.error.StripeError as e:
        logger.warning("Subscription metadata search failed for org %s: %s", org_id, e)

    # Path 3: scan recent checkout sessions by client_reference_id (legacy/fallback)
    try:
        sessions = stripe.checkout.Session.list(limit=20)
        for cs in sessions.auto_paging_iter():
            if cs.get("client_reference_id") != org_id:
                continue
            if cs.get("status") != "complete":
                continue
            sub_id = cs.get("subscription")
            if not sub_id:
                continue
            try:
                sub = stripe.Subscription.retrieve(sub_id)
                if _sget(sub, "status") in ("active", "trialing", "past_due"):
                    customer = cs.get("customer")
                    if customer and not getattr(org, "stripe_customer_id", None):
                        org.stripe_customer_id = customer
                        db_session.add(org)
                        db_session.commit()
                    return sub
            except stripe.error.StripeError:
                continue
    except stripe.error.StripeError as e:
        logger.warning("Checkout session search failed for org %s: %s", org_id, e)

    return None


@router.get("/subscription-status/{org_id}")
def get_subscription_status(
    org_id: str,
    session: Session = Depends(get_session_dep),
):
    """
    Return current subscription details from Stripe for the org.
    Includes status, current_period_end, cancel_at_period_end, and plan.
    """
    org = session.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    result = {
        "plan": getattr(org, "plan", PLAN_NONE) or PLAN_NONE,
        "trial_ends_at": org.trial_ends_at.isoformat() if org.trial_ends_at else None,
        "trial_used": bool(getattr(org, "trial_used", False)),
        "stripe_status": None,
        "current_period_end": None,
        "cancel_at_period_end": False,
        "cancel_at": None,
    }

    customer_id = getattr(org, "stripe_customer_id", None)
    if not customer_id or not settings.stripe_secret_key:
        return result

    try:
        sub = _get_active_subscription(customer_id)
    except StripeModeMismatchError:
        org.stripe_customer_id = None
        session.add(org)
        session.commit()
        return result

    if sub:
        result["stripe_status"] = _sget(sub, "status")
        result["current_period_end"] = _ts(_sget(sub, "current_period_end"))
        result["cancel_at_period_end"] = bool(_sget(sub, "cancel_at_period_end", False))
        result["cancel_at"] = _ts(_sget(sub, "cancel_at"))

    return result


def _apply_subscription_to_org(org: Organization, sub: object, current_plan: str, session: Session, org_id: str) -> dict:
    """Helper: given a Stripe subscription object, update org plan in DB and return result dict."""
    items = sub.get("items", {}).get("data", [])
    price_id = items[0]["price"]["id"] if items else None
    synced_plan = _price_id_to_plan(price_id)

    changed = synced_plan != current_plan or not getattr(org, "stripe_customer_id", None)
    # Always mark trial_used=True once we see any Stripe subscription (even cancelled)
    if not getattr(org, "trial_used", False):
        changed = True
    if changed:
        org.plan = synced_plan
        org.trial_used = True
        # Save customer_id if we got it from subscription
        customer = sub.get("customer")
        if customer and not getattr(org, "stripe_customer_id", None):
            org.stripe_customer_id = customer
        if synced_plan != PLAN_PRO:
            org.trial_ends_at = None
        session.add(org)
        session.commit()
        logger.info("sync-plan: healed org %s from %s → %s (stripe_status=%s)", org_id, current_plan, synced_plan, _sget(sub, "status"))

    return {
        "plan": synced_plan,
        "synced": changed,
        "stripe_status": _sget(sub, "status"),
    }


@router.post("/sync-plan")
def sync_plan(
    req: StartProTrialRequest,  # reuse {org_id} model
    session: Session = Depends(get_session_dep),
):
    """
    Auto-heal: find any active/trialing Stripe subscription for this org and write the correct
    plan to the DB. Works even when stripe_customer_id is missing.
    Called on every billing page load and useOrg init — no webhook required.
    """
    if not settings.stripe_secret_key:
        return {"plan": "none", "synced": False}

    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    current_plan = (getattr(org, "plan", PLAN_NONE) or PLAN_NONE).lower()

    sub = _find_subscription_for_org(org, session, req.org_id)
    if sub:
        result = _apply_subscription_to_org(org, sub, current_plan, session, req.org_id)
        result["trial_used"] = bool(getattr(org, "trial_used", False))
        return result

    return {"plan": current_plan, "synced": False, "stripe_status": None, "trial_used": bool(getattr(org, "trial_used", False))}


@router.post("/verify-checkout")
def verify_checkout(
    req: VerifyCheckoutRequest,
    session: Session = Depends(get_session_dep),
):
    """
    Called immediately after Stripe redirects to the success URL.
    Retrieves the Stripe checkout session, confirms payment, and updates the org plan in the DB.
    This is more reliable than waiting for webhooks.
    """
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=503, detail="Billing is not configured")

    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    try:
        checkout_session = stripe.checkout.Session.retrieve(
            req.session_id,
            expand=["subscription", "subscription.items.data.price"],
        )
    except stripe.error.StripeError as e:
        logger.exception("Stripe verify-checkout error: %s", e)
        raise HTTPException(status_code=400, detail=str(e))

    # Verify this session belongs to this org
    session_org_id = checkout_session.get("client_reference_id") or (
        checkout_session.get("metadata") or {}
    ).get("org_id")
    if session_org_id and session_org_id != req.org_id:
        raise HTTPException(status_code=403, detail="Session does not belong to this organization")

    status = checkout_session.get("payment_status")  # "paid" | "unpaid" | "no_payment_required" (trial)
    cs_status = checkout_session.get("status")  # "complete" | "expired" | "open"

    if cs_status != "complete":
        return {"plan": org.plan or PLAN_NONE, "verified": False, "reason": f"Checkout status: {cs_status}"}

    # Update stripe customer ID
    customer = checkout_session.get("customer")
    if customer:
        org.stripe_customer_id = customer

    # Clear no-card trial if they just paid
    org.trial_ends_at = None

    # Determine plan from subscription price
    sub = checkout_session.get("subscription")
    determined_plan = PLAN_STARTER  # default
    if sub and isinstance(sub, object) and hasattr(sub, "items"):
        # Expanded subscription object
        items = sub.items.data if hasattr(sub, "items") else []
        price_id = items[0].price.id if items else None
        determined_plan = _price_id_to_plan(price_id)
    elif sub and isinstance(sub, str):
        # Non-expanded subscription ID — fetch it
        try:
            sub_obj = stripe.Subscription.retrieve(sub)
            items = sub_obj.get("items", {}).get("data", [])
            price_id = items[0]["price"]["id"] if items else None
            determined_plan = _price_id_to_plan(price_id)
        except stripe.error.StripeError:
            determined_plan = PLAN_STARTER

    org.plan = determined_plan
    session.add(org)
    session.commit()
    session.refresh(org)
    logger.info("verify-checkout: set org %s to plan %s (session %s)", req.org_id, determined_plan, req.session_id)
    return {"plan": determined_plan, "verified": True}


@router.post("/create-checkout-session")
def create_checkout_session(
    req: CreateCheckoutRequest,
    session: Session = Depends(get_session_dep),
):
    """Create a Stripe Checkout session for subscribing to Starter or Pro."""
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

    is_starter_plan = req.plan == "starter" or price_id == settings.stripe_price_starter
    trial_already_used = getattr(org, "trial_used", False)

    try:
        kwargs: dict = {
            "mode": "subscription",
            "line_items": [{"price": price_id, "quantity": 1}],
            "success_url": req.success_url,
            "cancel_url": req.cancel_url,
            "client_reference_id": req.org_id,
            "metadata": {"org_id": req.org_id},
            # Always tag the subscription with org_id so sync-plan can find it
            # even when the webhook never fires and stripe_customer_id is missing.
            "subscription_data": {"metadata": {"org_id": req.org_id}},
        }
        # 14-day free trial for Starter — only if they haven't used a trial before
        if is_starter_plan and not trial_already_used:
            kwargs["subscription_data"]["trial_period_days"] = 14

        if getattr(org, "stripe_customer_id", None):
            kwargs["customer"] = org.stripe_customer_id
        elif req.customer_email:
            kwargs["customer_email"] = req.customer_email.strip()
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide customer_email or ensure org has a Stripe customer (visit Billing first).",
            )
        try:
            checkout = stripe.checkout.Session.create(**kwargs)
        except stripe.error.StripeError as e:
            if "customer" in kwargs and _is_stripe_mode_mismatch(e):
                # Stored customer was created in the other Stripe mode. Clear it and retry with email.
                logger.info("Clearing stripe_customer_id for org %s (Stripe mode mismatch), retrying checkout", req.org_id)
                org.stripe_customer_id = None
                session.add(org)
                session.commit()
                del kwargs["customer"]
                if req.customer_email and req.customer_email.strip():
                    kwargs["customer_email"] = req.customer_email.strip()
                    checkout = stripe.checkout.Session.create(**kwargs)
                else:
                    raise HTTPException(
                        status_code=400,
                        detail="Your billing account was created in a different environment. Please try again — we've reset the link.",
                    ) from e
            else:
                raise

        # Mark trial as used if a trial was included
        if is_starter_plan and not trial_already_used:
            org.trial_used = True
            session.add(org)
            session.commit()

        trial_included = is_starter_plan and not trial_already_used
        return {"url": checkout.url, "session_id": checkout.id, "trial_included": trial_included}
    except stripe.error.StripeError as e:
        logger.exception("Stripe checkout error: %s", e)
        if _is_stripe_mode_mismatch(e):
            raise HTTPException(
                status_code=400,
                detail="Stripe test/live mismatch: your API key is test mode but your price IDs (or customer) are from live mode. In Stripe Dashboard switch to Test mode and set STRIPE_PRICE_STARTER, STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PRO_ANNUAL to test price IDs — or use live keys and live price IDs for production.",
            ) from e
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/start-pro-trial")
def start_pro_trial(
    req: StartProTrialRequest,
    session: Session = Depends(get_session_dep),
):
    """Start 14-day Pro trial (no card). Only for orgs that have never used a trial before."""
    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    plan = (getattr(org, "plan", "none") or "none").lower()
    if plan != "none":
        raise HTTPException(
            status_code=400,
            detail="Pro trial is only for new accounts. You already have a plan.",
        )
    if getattr(org, "trial_used", False):
        raise HTTPException(
            status_code=400,
            detail="You have already used your free trial. Subscribe directly to get started.",
        )
    org.plan = PLAN_PRO
    org.trial_ends_at = datetime.utcnow() + timedelta(days=14)
    org.trial_used = True
    session.add(org)
    session.commit()
    logger.info("Started Pro trial for org %s until %s", req.org_id, org.trial_ends_at)
    return {"plan": "pro", "trial_ends_at": org.trial_ends_at.isoformat()}


@router.post("/cancel-trial")
def cancel_trial(
    req: CancelTrialRequest,
    session: Session = Depends(get_session_dep),
):
    """
    Cancel an active Pro no-card trial immediately.
    Sets the org plan back to 'none' and clears trial_ends_at.
    """
    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    plan = (getattr(org, "plan", "none") or "none").lower()
    if plan != PLAN_PRO or not org.trial_ends_at:
        raise HTTPException(
            status_code=400,
            detail="No active Pro trial to cancel.",
        )
    org.plan = PLAN_NONE
    org.trial_ends_at = None
    org.trial_used = True  # trial consumed — no second trial
    session.add(org)
    session.commit()
    logger.info("Cancelled Pro trial for org %s", req.org_id)
    return {"plan": PLAN_NONE, "message": "Trial cancelled successfully."}


@router.post("/cancel-subscription")
def cancel_subscription(
    req: CancelSubscriptionRequest,
    session: Session = Depends(get_session_dep),
):
    """
    Cancel the org's active Stripe subscription.
    - For active (paid) subscriptions: cancels at end of billing period so user keeps access.
    - For trialing subscriptions: cancels immediately (no charge will ever be made).
    Works even when stripe_customer_id is missing on the org (uses fallback subscription search).
    """
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=503, detail="Billing is not configured")

    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    # Find the subscription via any available method
    sub = _find_subscription_for_org(org, session, req.org_id)
    if not sub:
        raise HTTPException(
            status_code=400,
            detail="No active subscription found. If you just subscribed, wait a moment and try again.",
        )

    is_trialing = _sget(sub, "status") == "trialing"

    # Already scheduled for cancellation
    if _sget(sub, "cancel_at_period_end") and not is_trialing:
        cancel_date = _ts(_sget(sub, "current_period_end"))
        return {
            "message": "Subscription is already scheduled to cancel.",
            "cancel_at": cancel_date,
            "current_period_end": cancel_date,
            "immediate": False,
        }

    try:
        if is_trialing:
            # Cancel immediately — trial never converts to paid, user loses access now
            stripe.Subscription.cancel(_sget(sub, "id"))
            # Update org plan to none immediately
            org.plan = PLAN_NONE
            org.trial_ends_at = None
            session.add(org)
            session.commit()
            logger.info("Immediately cancelled trialing subscription for org %s", req.org_id)
            return {
                "message": "Trial cancelled. You will not be charged.",
                "cancel_at": None,
                "current_period_end": None,
                "immediate": True,
            }
        else:
            # Cancel at period end — user keeps access until billing cycle ends
            updated_sub = stripe.Subscription.modify(_sget(sub, "id"), cancel_at_period_end=True)
            cancel_date = _ts(_sget(updated_sub, "current_period_end"))
            logger.info("Scheduled cancellation for org %s sub %s, ends %s", req.org_id, _sget(sub, "id"), cancel_date)
            return {
                "message": "Subscription will be cancelled at the end of the billing period.",
                "cancel_at": cancel_date,
                "current_period_end": cancel_date,
                "immediate": False,
            }
    except stripe.error.StripeError as e:
        logger.exception("Stripe cancel error: %s", e)
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/reactivate-subscription")
def reactivate_subscription(
    req: CancelSubscriptionRequest,
    session: Session = Depends(get_session_dep),
):
    """
    Undo a pending cancellation — reactivate a subscription that was set to cancel at period end.
    """
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=503, detail="Billing is not configured")

    org = session.get(Organization, req.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    sub = _find_subscription_for_org(org, session, req.org_id)
    if not sub:
        raise HTTPException(status_code=400, detail="No active subscription found.")

    if not _sget(sub, "cancel_at_period_end"):
        return {"message": "Subscription is not scheduled to cancel. No action needed."}

    try:
        stripe.Subscription.modify(_sget(sub, "id"), cancel_at_period_end=False)
        logger.info("Reactivated subscription for org %s", req.org_id)
        return {"message": "Subscription reactivated successfully."}
    except stripe.error.StripeError as e:
        logger.exception("Stripe reactivate error: %s", e)
        raise HTTPException(status_code=400, detail=str(e))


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
        if _is_stripe_mode_mismatch(e):
            org.stripe_customer_id = None
            session_db.add(org)
            session_db.commit()
            logger.info("Cleared stripe_customer_id for org %s (Stripe mode mismatch)", req.org_id)
            raise HTTPException(
                status_code=400,
                detail="Your billing account was created in a different Stripe environment (test vs live). Start a new subscription from the Billing page to link your account.",
            ) from e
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
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.SignatureVerificationError:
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
            # Clear any no-card trial when they checkout (paid subscription)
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
                    # Fall back based on the checkout plan metadata
                    plan_meta = (sess.get("metadata") or {}).get("plan", "")
                    org.plan = PLAN_STARTER if "starter" in plan_meta else PLAN_PRO
            else:
                org.plan = PLAN_STARTER
            session_db.add(org)
            session_db.commit()
            logger.info("Updated org %s to plan %s after checkout", org_id, org.plan)

    elif event.type == "customer.subscription.updated":
        sub = event.data.object
        customer_id = sub.get("customer")
        # If cancel_at_period_end is set, subscription is still active until period ends
        # Only downgrade when status becomes inactive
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
            org.trial_ends_at = None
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
