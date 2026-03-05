# SupportCopilot — Features & Capabilities for Business Owners

**SupportCopilot** is an AI-powered support chatbot that helps your business answer customer questions 24/7 using your own content, and hands off to a human when needed.

---

## What SupportCopilot Does

SupportCopilot gives your website a **Virtual Assistant** that:

1. **Answers questions** from your knowledge base (documents, website content, FAQs) using AI  
2. **Cites sources** so visitors see where answers come from  
3. **Escalates to a human** when the visitor asks to talk to someone or when the AI cannot answer  
4. **Lets you reply directly** to visitors from your dashboard so you can handle complex issues yourself  

---

## Key Features

### 1. **Knowledge Base — Train the AI on Your Content**

You control what the chatbot knows. Add content in several ways:

| Source Type | What You Add | Best For |
|-------------|--------------|----------|
| **Documents** | PDF, DOCX, TXT, MD, RST, HTML, CSV | Product guides, manuals, policies |
| **Website** | Any URL (crawl depth 1–3) | Existing site, blog, docs |
| **FAQ** | Q&A pairs | Common questions, pricing, shipping |

- Supports multiple sources per organization (Starter: up to 3; Pro/Business: unlimited)  
- Content is chunked and indexed for fast retrieval  
- Knowledge base stored in ChromaDB Cloud (when configured) or local; persists across deploys with Chroma Cloud  
- Source status: pending → processing → ready (or failed)  
- You can update or remove sources anytime  

### 2. **AI Chat with RAG (Retrieval-Augmented Generation)**

- Answers are based on **your content**, not generic knowledge  
- Citations: the assistant shows which document or page it used  
- Follow-up questions use recent conversation context  
- Prompt-injection protection to reduce misuse  
- **Confidence gating**: relaxed threshold so generic queries (e.g. “What can you help me with?”) still reach the AI  
- **Answer modes** (Pro/Business):  
  - **Flexible** — Allow general help; label answers without citations  
  - **Strict** — Only answer when a source is cited; otherwise escalate  

### 3. **Embeddable Chat Widget**

Add the Virtual Assistant to your website in minutes:

- **Floating button** — Site-wide floating button (bottom-right) that opens a chat panel  
- **Inline embed** — Chat embedded in a specific section (e.g. Support page, “Ask about our product”)  
- **Embed mode** — Panel-only view with no launcher inside the iframe; use your own button/container  

- Works on any website (HTML, WordPress, React, etc.)  
- Responsive and mobile-friendly  
- Scrollable chat history  
- Quick actions: “What can you help me with?”, “Talk to a human”  
- **“Powered by SupportCopilot” badge** (Starter only) — Shown in the widget footer for Starter plans; Pro and Business have no branding. The widget fetches branding config from the API so it updates automatically when you upgrade.

### 4. **Talk to Human / Escalation**

When visitors need a person:

- **One click** — “Talk to a human” opens an optional contact form (email, phone)  
- **You’re notified immediately** — Slack and/or email with:  
  - Reason for escalation  
  - Conversation summary  
  - Visitor contact (if provided)  
  - Link to the full conversation  

- **Intent-based escalation** — Auto-escalate for refunds, legal, complaints, “speak to agent”  
- **Human-only mode** — Once escalated, the AI stops replying; only you and the visitor chat  

### 5. **Reply to Visitors from the Dashboard**

- **View full conversations** — See the whole thread in your dashboard  
- **Reply in-chat** — Write a message; it appears in the visitor’s chat  
- Visitors see your reply within ~20 seconds (automatic polling)  
- Full context (question, prior messages, citations) in one place  

### 6. **Escalation Management**

- **Claim / Unclaim** — Assign yourself or release an escalation  
- **Priority** — Mark as Normal or Urgent  
- **Close** — Mark resolved when done  
- **New badge** — Highlights escalations created in the last 24 hours  
- Filter by status: all, open, closed  

### 7. **Owner Notifications**

- **Slack** — Rich alerts with reason, contact info, and conversation preview (per-org webhook)  
- **Email** — Escalation emails to owner email (SMTP) when someone asks to talk to a human  
- **Webhook** (Pro/Business) — POST JSON to your URL (e.g. Zapier, Zendesk) on escalation; event: `escalation.created`  
- **Dashboard** — “New” badge on recent escalations  

### 8. **Dashboard & Navigation**

| Section | Path | Purpose |
|---------|------|---------|
| **Overview** | `/dashboard` | Sources count, conversations, escalations (open, 7d stats) |
| **Analytics** | `/dashboard/analytics` | KPIs, charts, top cited sources (Pro/Business) |
| **Sources** | `/dashboard/sources` | Add website, FAQ, or upload documents; manage and delete sources |
| **Conversations** | `/dashboard/conversations` | Browse chats, open detail, reply to visitors |
| **Escalations** | `/dashboard/escalations` | Open/closed, claim, priority, close, view conversation |
| **Settings** | `/dashboard/settings` | Org name, Slack, webhook, owner email, answer mode, domain allowlist, retention, embed code |
| **Billing** | `/dashboard/billing` | Subscribe, manage plan, cancel or reactivate subscription, Stripe portal |
| **Evals** | `/dashboard/evals` | Create datasets, run evals, view groundedness and keyword scores |

### 9. **Analytics** (Pro / Business)

- **Key metrics**: Conversations, messages, unique visitors, new/returning, escalations and rate, deflection rate, leads captured, hours saved, avg messages per conversation, avg first response time, avg escalation close time, escalations claimed  
- **Activity over time** — Line/area chart by day  
- **Peak hours** — When conversations start (hourly)  
- **Messages per conversation** — Distribution buckets  
- **Top escalation reasons** — Horizontal bar chart  
- **Escalation priority** — Pie chart (normal vs urgent)  
- **Top unanswered questions** — Questions that led to escalation (improve knowledge base)  
- **Top cited sources** — Which sources are used most  
- **Date range** — 7, 14, 30, or 90 days  
- **Customer analytics** — Shareable link `/analytics/{orgId}?days=7` for stakeholders; embed via iframe  

### 10. **Evals**

- Create **datasets** with questions and expected keywords (comma-separated)  
- **Run evals** — Score groundedness (answer based on sources) and keyword presence  
- Use results to improve knowledge base and prompt tuning  

### 11. **Billing & Subscription Plans**

| Tier | Price | Limits | Notes |
|------|-------|--------|-------|
| **None** | — | No access until subscribed | New signups start here; must subscribe to use product |
| **Starter** | $19/mo | 1 org, 3 sources, 500 conversations/month, “Powered by SupportCopilot” badge in widget | 14-day free trial, card required |
| **Pro** | $50/mo or $500/yr | 20 sources, 5,000 conversations/month | 14-day free trial, no card; full analytics, webhooks, domain allowlist, retention, no branding |
| **Business** | Custom | Multiple orgs, high limits, SSO, SLA | Contact for custom pricing |

- **Starter trial**: 14-day free trial, card required upfront; no charge until trial ends, then $19/mo.  
- **Pro trial**: No card; 14 days full access; after trial, access revoked until you subscribe.  
- **One trial per account**: If you start and then cancel a trial (Starter or Pro), you cannot get another free trial. You must subscribe at full price to continue.  
- **Pro conversations**: 5,000/month fair-use cap (not “unlimited”); overage can be discussed for Business.  
- **Billing**: Stripe Checkout and Customer Portal. Plan is synced reliably after checkout (verify-checkout + sync-plan) even if Stripe webhooks are not configured.  
- **Cancel subscription**: For trials (Starter or Pro), cancellation is immediate. For paid subscriptions, cancellation is at the end of the billing period; you can “Undo cancellation” before that date.  
- **Stripe test vs live**: Use test API key with test price IDs for testing; use live key with live price IDs for production. The app clears stale customer IDs and returns clear errors if keys and IDs don’t match.

**Trust & reliability:** Plan state is synced from Stripe on every billing page load and dashboard load (sync-plan), and right after checkout (verify-checkout), so the correct plan is shown even when webhooks are not configured. Cancel and reactivate actions work for both Stripe-managed subscriptions and Pro no-card trials.

### 12. **Settings & Configuration**

- **Organization name** — Display name  
- **Slack webhook URL** — Per-org escalation alerts  
- **Webhook URL** (Pro/Business) — Zapier, Zendesk, etc.  
- **Owner email** — Escalation notifications (SMTP)  
- **Answer mode** (Pro/Business) — Strict or Flexible  
- **Allowed domains** (Pro/Business) — Restrict widget to specific origins; empty = allow all  
- **Conversation retention (days)** (Pro/Business) — Auto-delete old conversations; 0 = keep forever  
- **Embed code** — Iframe + resize script for your site (shown when plan is Starter or above)  
- **Customer analytics link** — Shareable stats page (shown when plan is Starter or above)  

### 13. **Security & Reliability**

- Org-scoped data — each business sees only its own data  
- Rate limiting to reduce abuse  
- CORS configured for production domains  
- **Domain allowlist** (Pro/Business) — Restrict widget to approved origins  
- **PII redaction** — Redact PII in stored messages  
- ChromaDB Cloud (optional) — Persistent knowledge base across deploys  

### 14. **Multi-Tenant / Multi-Organization**

- Each business (organization) has its own:  
  - Knowledge base  
  - Conversations  
  - Escalations  
  - Settings  
- **Organization switcher** in dashboard sidebar  
- Ideal for agencies or SaaS platforms serving multiple clients  

### 15. **Landing & In-App Chat**

- **Floating chat button** — Site-wide floating button (bottom-right) that opens the chat panel; available on all pages  
- **“Ask about our product”** — Inline chat section on the homepage for product questions  
- **Product & dashboard docs** — Upload `PRODUCT_OVERVIEW_FOR_CHATBOT.md` and `DASHBOARD_NAVIGATION_FOR_CHATBOT.md` as sources so the chatbot can answer product and navigation questions  

---

## Plan Enforcement

| Feature | None | Starter ($19/mo) | Pro ($50/mo) | Business (Custom) |
|---------|------|------------------|-------------|-------------------|
| Sources | — | 3 | 20 | Custom |
| Conversations/month | — | 500 | 5,000 | Custom |
| “Powered by SupportCopilot” (widget) | — | Yes | No | No |
| Overview, Sources, Conversations, Escalations | — | ✓ | ✓ | ✓ |
| Embed code, analytics link | — | ✓ | ✓ | ✓ |
| Analytics (KPIs, charts, top sources) | — | — | ✓ | ✓ |
| Answer mode (strict/flexible) | — | — | ✓ | ✓ |
| Webhooks (Zapier, etc.) | — | — | ✓ | ✓ |
| Domain allowlist | — | — | ✓ | ✓ |
| Data retention (auto-delete) | — | — | ✓ | ✓ |
| SSO, SLA, dedicated support | — | — | — | ✓ |

---

## How SupportCopilot Helps Your Business

### For Small Businesses

- **24/7 availability** — Answer common questions outside business hours  
- **Lower support load** — Simple questions handled by the AI  
- **Faster replies** — Instant answers for FAQs, pricing, and basic requests  
- **Scalability** — Handle more visitors without hiring more support staff  

### For Medium & Larger Businesses

- **Consistent answers** — Everyone gets the same information from your docs  
- **Reduced response time** — AI answers in seconds  
- **Clear handoff** — Escalations include context and contact info  
- **One place to manage** — Dashboard for conversations, escalations, settings, analytics  
- **Domain allowlist & retention** — Control where the widget runs and how long data is kept  

### For Agencies & SaaS

- **Multi-tenant** — One product, many client organizations  
- **White-label ready** — Embed the widget on any client site  
- **Per-org configuration** — Each client has its own knowledge base, notifications, and settings  

### For E‑commerce & Portfolios

- **Product and shipping FAQs** — “Where is my order?”, “How do returns work?”  
- **Portfolio FAQ** — “Tell me about your projects and experience”  
- **Lead capture** — Optional email/phone when visitors escalate  

---

## Typical Use Cases

1. **Product support** — Product docs, manuals, troubleshooting  
2. **Customer service** — Policies, shipping, returns, contact options  
3. **Internal help** — HR, IT, or process FAQs  
4. **Lead qualification** — Answer pre-sales questions and capture contacts on escalation  
5. **Portfolio / professional sites** — Explain your work and expertise  
6. **Documentation sites** — Answer questions from technical docs  
7. **Landing-page chat** — Let visitors ask about your product; index product and dashboard docs  

---

## Getting Started (For Business Owners)

1. **Sign up** — Create an account and organization  
2. **Subscribe** — Go to Billing; subscribe to Starter (14-day trial, card required) or start Pro trial (14 days, no card). You can only use one free trial per organization; after cancelling a trial, you must subscribe at full price.  
3. **Add sources** — Upload documents, add website URLs, or create FAQ entries in Sources  
4. **Wait for indexing** — Sources move from “processing” to “ready”  
5. **Configure notifications** — Set owner email and Slack webhook in Settings  
6. **Embed the widget** — Copy the snippet from Settings and paste it on your site (Starter shows “Powered by SupportCopilot” in the widget; Pro/Business do not)  
7. **Test** — Ask questions in the widget and verify escalations  
8. **Monitor** — Use the dashboard to reply to visitors, review escalations, and check analytics (Pro/Business for full analytics)  

---

## Support & Integration

- **Slack** — Escalation alerts and links to conversations (per-org webhook)  
- **Email** — Escalation notifications to your inbox (SMTP)  
- **Webhooks** (Pro/Business) — POST `escalation.created` to Zapier, Zendesk, etc.  
- **Embeddable widget** — Works on most websites with a simple iframe snippet  
- **API** — REST API for custom integrations  
- **Contact** — supportcopilotai@gmail.com, +1 (203) 224-0522 (for Business/custom plans)  

---

## Summary

SupportCopilot gives you an AI assistant that:

- Answers from your content  
- Cites sources  
- Escalates to you when needed  
- Lets you reply directly in the chat  
- Notifies you by Slack, email, and webhooks  
- Runs 24/7 and scales with your traffic  
- Supports billing (Starter $19/mo, Pro $50/mo, Business custom) with one free trial per account, cancel/reactivate flows, and reliable plan sync after Stripe checkout  
- Shows “Powered by SupportCopilot” in the widget for Starter only; Pro and Business have no branding  
- Offers full analytics, domain allowlist, retention, and strict/flexible answer mode on Pro and Business  

You keep control: your content, your notifications, and your replies. The AI handles the repetitive questions; you handle the ones that need a human touch.
