# Subscription Plans — Product Scaling & Customer Acquisition

This document outlines the pricing strategy behind SupportCopilot’s tiers and how they support growth and acquisition.

---

## Plan structure (website)

| Tier       | Price    | Goal                          |
|-----------|----------|--------------------------------|
| **Starter** | $0/mo   | Acquire users, reduce friction |
| **Pro**     | $79/mo  | Primary paid tier, scale revenue |
| **Business**| Custom  | High ACV, sales-led, enterprise |

---

## Why this structure works

### 1. **Starter (Free) — Customer acquisition**
- **Low barrier:** No credit card, full product experience so teams can see value before paying.
- **Limits that matter:** 1 org, 3 sources, 500 conversations/month — enough to validate use cases without giving away unlimited scale.
- **Conversion path:** “Get started free” → usage → hit limits or need analytics/webhooks → upgrade to Pro.
- **Best practice:** Free tier should feel complete, not crippled; limits create a natural upgrade moment.

### 2. **Pro ($79/mo) — Product scaling & revenue**
- **Anchor:** Positions Free as a trial and Business as “when you need more.” Pro is the default choice for serious teams.
- **Pricing:** In the sweet spot for SMB SaaS ($50–150/mo). Easy to justify with “hours saved” and deflection metrics from your own analytics.
- **Features that drive upgrades:** Unlimited usage, full analytics, webhooks, domain allowlist, data retention — all things growing teams need.
- **Positioning:** “Most popular” badge and a clear CTA (“Start Pro trial”) to steer signups toward paid.

### 3. **Business (Custom) — Scaling ACV**
- **For whom:** Multiple orgs, compliance, SSO, SLA, dedicated support.
- **Motion:** Contact-driven (phone + email). Your Contact section supports this with +1 (857) 395-9451.
- **Pricing:** Custom quotes let you capture value from larger deals without confusing the main pricing page.

---

## Tactical tips

- **Trials:** Consider 14-day Pro trial (no card) so users experience unlimited usage before committing.
- **Annual discount:** Offer 2 months free on annual Pro (e.g. $790/year) to improve LTV and reduce churn.
- **Usage-based add-ons (later):** Extra conversations or sources beyond plan limits can add revenue as accounts grow.
- **Contact us:** The phone number and email (sabhisheksagar200@gmail.com) in the Contact section are the main lead capture for Business; keep them visible and easy to find.

---

## Where to change pricing

- **Website:** `apps/web/app/page.tsx` — search for “$0”, “$79”, and “Custom” in the Pricing section.
- **Backend:** There is no billing implementation yet. When you add Stripe/Lemon Squeezy/etc., enforce limits per plan (e.g. by `org_id` and plan tier) and gate features (e.g. webhooks, analytics) by plan.
