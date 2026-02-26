# Analytics Dashboard

SupportCopilot provides analytics for both **dashboard owners** and **customers** (orgs or stakeholders).

---

## For You (Dashboard Owner)

Navigate to **Dashboard → Analytics** for comprehensive metrics:

### Key Metrics (KPIs)

| Metric | Description |
|--------|-------------|
| **Conversations** | Total chats in the selected period |
| **Messages** | Total user + assistant messages |
| **Unique visitors** | Distinct visitors (by visitor_id) |
| **New / Returning** | First-time vs repeat visitors |
| **Escalations** | Escalation count and rate (%) |
| **Open / Closed** | Escalation status breakdown |
| **Avg msgs/conv** | Average message count per conversation |
| **Avg first response** | Time from first user message to first assistant reply |
| **Avg escalation close** | Time from escalation creation to closure |
| **Escalations claimed** | How many escalations were claimed by your team |
| **Sources / Documents / Chunks** | Knowledge base size |

### Charts & Visualizations

- **Activity over time** — Line/area chart: conversations, messages, escalations, unique visitors by day
- **Peak hours** — Bar chart: when conversations start (hourly distribution)
- **Messages per conversation** — Buckets: 1–2, 3–5, 6–10, 11–20, 21+
- **Top escalation reasons** — Horizontal bar chart
- **Escalation priority** — Pie chart: normal vs urgent
- **Top cited sources** — Table: which knowledge sources are used most in answers

### Date Range

Select **7, 14, 30, or 90 days** to filter all metrics.

---

## For Your Customers (Org Stakeholders)

Share a lightweight stats page:

- **URL:** `https://your-app.com/analytics/{orgId}?days=7`
- **Settings → Customer analytics** shows the shareable link

### Metrics Shown

- Conversations, messages, unique visitors
- Escalations and escalation rate
- Avg messages per conversation
- Configurable period: 7, 14, 30, 90 days

Embed via iframe for internal dashboards or stakeholder reports.

---

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /analytics/overview?org_id=&days=` | Full analytics (KPIs, time series, distributions) |
| `GET /analytics/summary?org_id=&days=` | Lightweight summary for embedding |
