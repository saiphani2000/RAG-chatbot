# Phase 2 & Phase 3 Changelog

## Phase 2

### HTML email
- Escalation emails are now sent as HTML with styled formatting (headers, summary block, contact info).
- Plain-text fallback is still attached for older clients.

### Dashboard improvements
- **Timestamps:** Escalations list now shows formatted timestamps (e.g. "Feb 11, 2025 3:42 PM").
- **Claim:** You can claim an open escalation and unclaim it later. Claimed escalations show who claimed them.
- **Priority:** Open escalations can be marked as urgent and back to normal.

### Database migration
If you have an existing database, run this before deploying:

```bash
psql $DATABASE_URL -f apps/api/migrations/add_escalation_claimed_by_priority.sql
```

Or manually:

```sql
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS claimed_by VARCHAR(255);
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS priority VARCHAR(50) DEFAULT 'normal';
```

## Phase 3

### Webhooks
- Add a **Webhook URL** in **Settings** to receive escalation events via HTTP POST.
- Each escalation triggers a POST to your URL with a JSON payload:
  - `event`: `"escalation.created"`
  - `org_id`, `conversation_id`, `escalation_id`
  - `reason`, `priority`, `conversation_summary`, `user_contact`
- Compatible with Zapier, Make, Zendesk, and custom integrations.

### Priority
- Escalations have a `priority` field (`normal` or `urgent`).
- Mark as urgent from the Escalations page; useful for routing or SLA tracking.

### Richer analytics
- Dashboard overview now includes:
  - **Conversations (7d)** — conversations in the last 7 days
  - **Escalations (7d)** — escalations in the last 7 days
