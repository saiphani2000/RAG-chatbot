# Subscription Plans — Product Scaling & Customer Acquisition

This document outlines the pricing strategy behind SupportCopilot's tiers and how they support growth and acquisition.

---

## Plan structure (website)

| Tier        | Price     | Goal                            |
|------------|-----------|----------------------------------|
| **Starter** | $19/mo    | Low barrier, validate use cases  |
| **Pro**     | $50/mo    | Primary paid tier, scale revenue |
| **Business**| Custom    | High ACV, sales-led, enterprise  |

---

## Why this structure works

### 1. **Starter ($19/mo) — Requires subscription**
- **Flow:** New customers get plan "none" by default. They must subscribe via Billing (Starter checkout) to access the product.
- **14-day free trial:** Credit card required upfront; no charge until trial ends. Then $19/month.
- **Limits that matter:** 1 org, 3 sources, 500 conversations/month, "Powered by SupportCopilot" badge — enforced in API.
- **Conversion path:** Hit limits or need analytics/webhooks/branding removal → upgrade to Pro via Dashboard → Billing.
- **Trust signal:** $19/mo feels like a real product; cheap pricing ($2) can undermine perceived quality.

### 2. **Pro ($50/mo) — Product scaling & revenue**
- **14-day trial, no card:** New users can start Pro trial without entering a card. Full Pro access for 14 days. After trial ends, access is revoked until they subscribe.
- **Anchor:** Positions Starter as "entry" and Business as "when you need more." Pro is the default choice for serious teams.
- **Pricing:** $50/mo or $500/year (2 months free). Configure Stripe Price IDs in API config.
- **Limits:** Up to 20 sources, 5,000 conversations/month (fair-use cap — not "unlimited", reduces cost risk).
- **Features that drive upgrades:** More sources and conversations, full analytics, webhooks, domain allowlist, data retention, no branding — gated by plan in backend.
- **Positioning:** "Most popular" badge and CTA ("Start 14-day free trial") on pricing; Billing page in dashboard for checkout and portal.

### 3. **Business (Custom) — Scaling ACV**
- **For whom:** Multiple orgs, compliance, SSO, SLA, dedicated support, high conversation volumes.
- **Motion:** Contact-driven (phone + email). Your Contact section supports this with +1 (203) 224-0522.
- **Pricing:** Custom quotes and usage-based pricing available for larger deals.

---

## Tactical tips

- **Trials:** Starter: 14-day free trial, card required upfront, then $19/mo. Pro: 14-day free trial, no card; after 14 days access is revoked until checkout.
- **Do not use "Unlimited conversations"** for Pro — use "5,000 conversations/month" to avoid unbounded costs.
- **Usage-based add-ons (later):** Extra conversations or sources beyond plan limits can add revenue as accounts grow.
- **Trust lines on pricing page:** "Answers come from your content — with citations." and "If unsure → handoff to a human. No guessing."
- **Contact us:** The phone number and email (sabhisheksagar200@gmail.com) in the Contact section are the main lead capture for Business; keep them visible and easy to find.

---

## Where to change pricing and billing

- **Website:** `apps/web/app/page.tsx` — Pricing section: Starter $19, Pro $50, annual $500.
- **Backend:** Stripe billing is implemented. Pro trial (no card): POST `/billing/start-pro-trial`. Revocation: `get_org_plan` checks `trial_ends_at` and downgrades expired Pro trials to "none". Enforcements: `app/plan_limits.py` (sources 3 / 500 convos for Starter; 20 sources / 5,000 convos for Pro); `app/routers/sources.py`, `app/routers/chat.py`, `app/routers/organizations.py` (webhook/org_settings), `app/routers/analytics.py` (overview). Billing: `app/routers/billing.py` (checkout, portal, webhook, start-pro-trial). Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL` in API env. **Update Stripe Price IDs** to reflect the new $19/mo Starter price.
