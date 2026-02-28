# Subscription Plans — Product Scaling & Customer Acquisition

This document outlines the pricing strategy behind SupportCopilot’s tiers and how they support growth and acquisition.

---

## Plan structure (website)

| Tier       | Price    | Goal                          |
|-----------|----------|--------------------------------|
| **Starter** | $2/mo   | Low barrier, validate use cases |
| **Pro**     | $50/mo  | Primary paid tier, scale revenue |
| **Business**| Custom  | High ACV, sales-led, enterprise |

---

## Why this structure works

### 1. **Starter ($2/mo) — Customer acquisition**
- **Low barrier:** Affordable entry so teams can see value before scaling.
- **Limits that matter:** 1 org, 3 sources, 500 conversations/month — enforced in API. Enough to validate use cases.
- **Conversion path:** Hit limits or need analytics/webhooks → upgrade to Pro via Dashboard → Billing.

### 2. **Pro ($50/mo) — Product scaling & revenue**
- **Anchor:** Positions Starter as trial and Business as “when you need more.” Pro is the default choice for serious teams.
- **Pricing:** $50/mo or $500/year (2 months free). Configure Stripe Price IDs in API config.
- **Features that drive upgrades:** Unlimited usage, full analytics, webhooks, domain allowlist, data retention — gated by plan in backend.
- **Positioning:** “Most popular” badge and CTA (“Start 14-day free trial”) on pricing; Billing page in dashboard for checkout and portal.

### 3. **Business (Custom) — Scaling ACV**
- **For whom:** Multiple orgs, compliance, SSO, SLA, dedicated support.
- **Motion:** Contact-driven (phone + email). Your Contact section supports this with +1 (857) 395-9451.
- **Pricing:** Custom quotes let you capture value from larger deals without confusing the main pricing page.

---

## Tactical tips

- **Trials:** 14-day Pro trial (configure in Stripe). Annual discount: $500/year (2 months free).
- **Usage-based add-ons (later):** Extra conversations or sources beyond plan limits can add revenue as accounts grow.
- **Contact us:** The phone number and email (sabhisheksagar200@gmail.com) in the Contact section are the main lead capture for Business; keep them visible and easy to find.

---

## Where to change pricing and billing

- **Website:** `apps/web/app/page.tsx` — Pricing section: Starter $2, Pro $50, annual $500.
- **Backend:** Stripe billing is implemented. Enforcements: `app/plan_limits.py` (sources 3, conversations/month 500 for Starter); `app/routers/sources.py`, `app/routers/chat.py`, `app/routers/organizations.py` (webhook/org_settings), `app/routers/analytics.py` (overview). Billing: `app/routers/billing.py` (checkout, portal, webhook). Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL` in API env.
