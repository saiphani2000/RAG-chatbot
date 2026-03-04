# SupportCopilot Dashboard — Navigation and In-App Guide

Use this document as a knowledge source for your chatbot so signed-in users can ask how to navigate the app, what each tab does, and where to find things. Upload it in **Dashboard → Sources** (same org as your product content or the org that powers in-app chat).

---

## How to open the dashboard

After you sign in, go to **Dashboard** from the main navigation or open **/dashboard** in your browser. The dashboard has a **sidebar on the left** with all main sections. Click any item to go to that page.

---

## Sidebar navigation (tabs)

The dashboard sidebar lists these tabs in order:

1. **Overview** — `/dashboard`
2. **Analytics** — `/dashboard/analytics`
3. **Sources** — `/dashboard/sources`
4. **Conversations** — `/dashboard/conversations`
5. **Escalations** — `/dashboard/escalations`
6. **Settings** — `/dashboard/settings`
7. **Billing** — `/dashboard/billing`
8. **Evals** — `/dashboard/evals`

You can also switch organizations using the **Organization switcher** at the bottom of the sidebar. Each organization has its own sources, conversations, escalations, and settings.

---

## Overview tab

**Path:** Dashboard → Overview, or `/dashboard`

**What it is:** A high-level summary of your organization.

**What you see:**
- Total number of **Sources**
- Total **Conversations**
- Total **Escalations** and **Open escalations**
- Optional: **Conversations (7d)** and **Escalations (7d)** for the last 7 days

Use it to quickly see how much content you have and how many chats and escalations you’ve had.

---

## Analytics tab

**Path:** Dashboard → Analytics, or `/dashboard/analytics`

**What it is:** Full analytics for your chatbot: KPIs, charts, and tables. **Available on Starter and Pro plans.** If your plan is "none", you need to subscribe (Billing) before Analytics and the analytics link in Settings are available.

**What you see:**
- **Key metrics:** Conversations, messages, unique visitors, new vs returning, escalations and escalation rate, deflection rate, leads captured, hours saved, open/closed escalations, avg messages per conversation, avg first response time, avg time to close escalation, escalations claimed, sources, documents, chunks.
- **Activity over time:** Line/area chart of conversations, messages, escalations, and unique visitors by day.
- **Peak hours:** Bar chart of when conversations start (by hour).
- **Messages per conversation:** Distribution (e.g. 1–2, 3–5, 6–10 messages).
- **Top escalation reasons:** Horizontal bar chart.
- **Escalation priority:** Pie chart (normal vs urgent).
- **Top unanswered questions:** Table of questions that led to escalation (useful for improving your knowledge base).
- **Top cited sources:** Which sources are used most in answers.

**Date range:** Use the 7d, 14d, 30d, 90d buttons at the top to change the period.

**Customer analytics:** In **Settings** you can find a shareable link to a lightweight stats page for stakeholders: `/analytics/{orgId}?days=7`. That page is separate from the dashboard Analytics tab.

---

## Sources tab

**Path:** Dashboard → Sources, or `/dashboard/sources`

**What it is:** Where you build your knowledge base. You add **sources** that the chatbot uses to answer questions.

**Types of sources:**
- **Website** — Enter a URL; we crawl the site (you can choose depth 1, 2, or 3) and index the text. Best for docs sites and blogs. Note: JavaScript-rendered (SPA) sites are not fully crawlable; use FAQ or documents for those.
- **FAQ** — Add question-and-answer pairs. Good for common questions, pricing, shipping, etc.
- **Upload file** — Upload PDF, DOCX, TXT, MD, RST, CSV, or HTML. Each file becomes a source.

**What you do:**
- Click **Website**, **FAQ**, or **Upload File** to open the form.
- For **Website:** enter optional name, URL, and crawl depth; click "Add & Index".
- For **FAQ:** enter a name and one or more Q&A pairs; click "Add & Index".
- For **Upload:** drag-and-drop or select files, then click "Index" to upload and index.
- Each source appears as a card with status: **pending**, **processing**, **ready**, or **failed**. When it’s **ready**, the chatbot can use it. You can expand a source to see indexed documents and chunk counts, and delete a source if needed.

**Plan limits:** Starter plan allows up to 3 sources; Pro has unlimited sources.

---

## Conversations tab

**Path:** Dashboard → Conversations, or `/dashboard/conversations`

**What it is:** A list of all chat conversations with visitors.

**What you see:** Each row shows a conversation ID (short), last updated time, and optional visitor ID. Click a row to open the **conversation detail** page.

**Conversation detail page** (`/dashboard/conversations/[id]`):
- Full thread of messages (user and assistant).
- For assistant messages, **citations** are shown: source title, optional URL, and a short quote. You can click the source title to open the original doc or page if a URL is present.
- **Reply to visitor:** At the bottom there is a "Reply to visitor" box. Type your message and click **Send**. Your reply appears in the visitor’s chat (they see it within about 20 seconds or when they send a new message). Use this to handle escalations or follow up after "Talk to a human".

---

## Escalations tab

**Path:** Dashboard → Escalations, or `/dashboard/escalations`

**What it is:** All times a visitor asked to talk to a human or the system escalated. You can filter, claim, set priority, and close items.

**Filters:** Use the **all**, **open**, **closed** buttons to filter by status.

**For each escalation you see:**
- A link to **View conversation** (opens the conversation detail page).
- **New** badge if it was created in the last 24 hours.
- **Urgent** badge if priority is set to urgent.
- Time, **reason**, **claimed by** (if someone claimed it), visitor **email** and **phone** (if they provided them), and a short **conversation summary**.

**Actions (for open escalations):**
- **Claim** — Assign yourself so the team knows who’s handling it.
- **Unclaim** — Remove your claim.
- **Urgent** / **Normal** — Set or clear urgent priority.
- **Close** — Mark the escalation as closed when the issue is resolved.

Use **View conversation** to read the full chat and use **Reply to visitor** on the conversation page to respond.

---

## Settings tab

**Path:** Dashboard → Settings, or `/dashboard/settings`

**What it is:** Organization-wide configuration: name, notifications, widget embed code, and chatbot behavior.

**Sections:**
- **Organization name** — Display name for your org. Edit and click **Save**.
- **Slack webhook URL** — For escalation notifications. When someone clicks "Talk to a human", we POST to this Slack webhook. Paste your Slack incoming webhook URL and click **Save**.
- **Webhook URL** — For Zapier, Zendesk, etc. We POST a JSON payload (event: `escalation.created`) when an escalation is created. Optional.
- **Answer mode** — **Flexible**: allow general help but label answers without citations. **Strict**: only answer when a source is cited; otherwise escalate. Also here: **Allowed domains** (comma-separated origins for the widget; leave empty to allow all), **Conversation retention (days)** (auto-delete conversations older than N days; 0 = keep forever). Click **Save** after changing.
- **Owner email** — Email where you receive escalation notifications. The API must have SMTP configured for email to work. Click **Save**.
- **Customer analytics** — Shareable link to the lightweight stats page for stakeholders. **Only visible if you have a plan (Starter or Pro).** If plan is "none", you’ll see a prompt to subscribe in Billing.
- **Embed on your website** — The iframe and script snippet to paste before `</body>` on your site so the chat widget appears. **Only visible if you have a plan.** If plan is "none", you’ll see a prompt to subscribe in Billing.

Each section has its own **Save** button. A green success message appears briefly after saving.

---

## Billing tab

**Path:** Dashboard → Billing, or `/dashboard/billing`

**What it is:** Manage your subscription and plan.

**What you see:**
- **Current plan:** none, starter, pro, or business.
- If **none:** You must subscribe to use the product. Options:
  - **Subscribe to Starter** — 14-day free trial, then **$19/month**; **card required**.
  - **Start Pro trial** — 14 days, **no card**; after 14 days access is revoked until you subscribe to Pro ($50/mo).
- If you have **Starter:** You can **Manage billing & subscription** (Stripe portal) or **Upgrade to Pro** ($50/mo or $500/yr).
- If you have **Pro** and are on trial: You’ll see when the trial ends and buttons to **Subscribe to Pro** ($50/mo or $500/yr).
- If you have **Pro** (paid) or **Starter:** **Manage billing & subscription** opens the Stripe customer portal where you can update payment method, see invoices, or cancel.

**Subscribe to get started banner:** If your plan is "none", a purple banner at the top of the dashboard (on every page except Billing) reminds you to subscribe and links to Billing.

---

## Evals tab

**Path:** Dashboard → Evals, or `/dashboard/evals`

**What it is:** Test and score how well your chatbot answers questions. You create **datasets** of questions and expected keywords, then **run** an eval. Results show groundedness (answer based on sources) and keyword presence.

**What you do:**
- Click **Create dataset**. Give it a name and add rows: **Question** and **Expected keywords (comma-separated)**. Add more rows with "+ Row". Click **Create**.
- Each dataset appears as a card with name and item count. Click **Run** to start an eval. You’re redirected to the **Eval run** page.

**Eval run page** (`/dashboard/evals/[runId]`):
- **Back** returns to the Evals list.
- **Avg Groundedness** and **Avg Keyword Score** (percentages).
- Per-question: question, model answer, groundedness score, keyword score. Use this to find weak answers and improve sources or FAQ.

---

## Quick reference: Where do I…?

- **Add content for the chatbot to use** → **Sources** (Website, FAQ, or Upload file).
- **See all chats** → **Conversations**; click one to read and **reply**.
- **See “Talk to a human” requests** → **Escalations**; filter by open/closed, claim, set urgent, close.
- **Reply to a visitor in chat** → **Conversations** → open the conversation → **Reply to visitor** box at the bottom.
- **Get the widget code for my website** → **Settings** → “Embed on your website” (requires a plan).
- **Get the customer analytics link** → **Settings** → “Customer analytics” (requires a plan).
- **Set Slack or email for escalation alerts** → **Settings** (Slack webhook URL, Owner email).
- **Change plan or pay** → **Billing**.
- **See metrics and charts** → **Analytics** (requires Starter or Pro).
- **Test answer quality** → **Evals** → create dataset → Run → view run results.
- **Switch organization** → Use the **Organization switcher** in the sidebar (bottom).

---

## Plan and access

- **Plan "none":** You must go to **Billing** and subscribe to Starter (card required, 14-day free trial then $19/mo) or start Pro trial (no card, 14 days free then $50/mo) to use the product. Until then, Analytics and the embed/analytics snippets in Settings are hidden.
- **Starter ($19/mo):** 1 org, 3 sources, 500 conversations/month; widget, citations, escalation; Slack and email notifications; "Powered by SupportCopilot" badge. Full Analytics and embed code in Settings.
- **Pro ($50/mo):** Up to 20 sources, 5,000 conversations/month, full analytics, webhooks, domain allowlist, data retention, no branding. Pro trial: 14 days no card; then subscribe or access is revoked.
- **Business (Custom):** Multiple orgs, high limits, SSO, SLA, dedicated support. Contact us for pricing.

If something doesn’t load or you see "Subscribe to get started", check **Billing** and ensure your plan is active.
