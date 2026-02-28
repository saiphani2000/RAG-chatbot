# Environment Variables for Railway Deployment

Set these in **Railway** → your service → **Variables** (or use **Variables** at the project level and reference them).

---

## Service 1: API (FastAPI backend)

**If the API crashes with "connection to server at localhost (127.0.0.1), port 5432 failed: Connection refused":** the API is using the default local database URL because **DATABASE_URL** is not set. Add a **PostgreSQL** plugin to your Railway project, then set **DATABASE_URL** (and **REDIS_URL**) on the **API** service — see table below. Redeploy the API after setting variables.

| Variable | Required | Where to get it | Example |
|----------|----------|-----------------|---------|
| **DATABASE_URL** | Yes | Railway: add **PostgreSQL** plugin → copy **Connection** URL (e.g. `DATABASE_URL`) | `postgresql://postgres:xxx@xxx.railway.app:5432/railway` |
| **REDIS_URL** | Yes | Railway: add **Redis** plugin → copy **REDIS_URL** (use **Public URL** if Celery runs elsewhere) | `redis://default:xxx@xxx.railway.app:42249` |
| **OPENAI_API_KEY** | Yes | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | `sk-proj-...` |
| **CLERK_SECRET_KEY** | Optional | [dashboard.clerk.com](https://dashboard.clerk.com) → API Keys | `sk_live_...` |
| **RATE_LIMIT_PER_MINUTE** | Optional | — | `60` |

**ChromaDB Cloud (recommended for production — keeps knowledge base across deploys):**

| Variable | Required | Where to get it | Example |
|----------|----------|-----------------|---------|
| **CHROMA_API_KEY** | For Cloud | [Chroma Cloud](https://www.trychroma.com/) → create account → API key | (from Chroma dashboard) |
| **CHROMA_TENANT** | If multi-tenant | Chroma Cloud dashboard → Tenant ID | `your-tenant-id` |
| **CHROMA_DATABASE** | If multi-database | Chroma Cloud dashboard → Database name | `default` or your DB name |

If **CHROMA_API_KEY** is set, the API uses **ChromaDB Cloud** instead of local `chroma_data/`, so your ingested documents persist across Railway redeploys. If you only have one tenant/database, you can leave **CHROMA_TENANT** and **CHROMA_DATABASE** empty (Chroma may infer them from the API key).

**Optional (notifications):**

| Variable | Example |
|----------|---------|
| WEB_APP_URL | `https://your-app.up.railway.app` — Dashboard URL for Slack "View conversation" links |
| ESCALATION_OWNER_EMAIL | `owner@yourcompany.com` — Email to receive "Talk to human" notifications (used when no org owner email is set in Settings) |
| SMTP_HOST | `smtp.gmail.com` |
| SMTP_PORT | `587` |
| SMTP_USER | your@email.com |
| SMTP_PASSWORD | app password |
| SMTP_FROM_EMAIL | sabhisheksagar200@gmail.com |
| SLACK_WEBHOOK_URL | `https://hooks.slack.com/services/...` |

---

## Service 2: Web (Next.js frontend)

| Variable | Required | Where to get it | Example |
|----------|----------|-----------------|---------|
| **NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY** | Yes | [dashboard.clerk.com](https://dashboard.clerk.com) → API Keys | `pk_live_...` |
| **CLERK_SECRET_KEY** | Yes | Same as above | `sk_live_...` |
| **NEXT_PUBLIC_API_URL** | Yes | Your **API** service public URL on Railway | `https://your-api-service.up.railway.app` |
| **NODE_ENV** | Recommended | Set to `production` so Clerk runs in production (stops redirect logs) | `production` |

Use your **deployed API URL** for `NEXT_PUBLIC_API_URL` (e.g. Railway’s generated URL or your custom domain).

**If every dashboard tab shows "Loading..." after sign-in:** the Web app cannot reach the API. Set `NEXT_PUBLIC_API_URL` on the **Web** service to your **API**'s public URL (no trailing slash). Redeploy the Web service after changing it.

**Clerk "development mode" / redirect logs:** Clerk treats the app as development when `NODE_ENV` is not `production`. Set **NODE_ENV=production** on the **Web** service so Clerk runs in production and does not log redirect messages.

---

## Service 3: Celery worker (optional separate service)

If you run Celery as its own Railway service (same repo, different start command), give it the same env as the API so it can reach DB and Redis:

| Variable | Required | Same as API |
|----------|----------|-------------|
| **DATABASE_URL** | Yes | Copy from API or from Postgres plugin |
| **REDIS_URL** | Yes | Copy from API or from Redis plugin (use **Public URL**) |
| **OPENAI_API_KEY** | Yes | Same as API |

---

## Checklist (copy this into Railway)

**API service:**

```
DATABASE_URL=<from Railway Postgres plugin>
REDIS_URL=<from Railway Redis plugin>
OPENAI_API_KEY=sk-proj-...
RATE_LIMIT_PER_MINUTE=60

# Optional: ChromaDB Cloud — keeps knowledge base across deploys
CHROMA_API_KEY=<from Chroma Cloud dashboard>
# CHROMA_TENANT=your-tenant-id
# CHROMA_DATABASE=default
```

**Web service:**

```
NODE_ENV=production
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
NEXT_PUBLIC_API_URL=https://YOUR-API-RAILWAY-URL.up.railway.app
```

**Celery worker (if separate):**

```
DATABASE_URL=<same as API>
REDIS_URL=<same as API - use public URL>
OPENAI_API_KEY=<same as API>
```

---

## Notes

- **NODE_ENV=production** (Web): Ensures Clerk runs in production mode so it does not log "redirect because no signed-in user" messages. Set this on the Web service in Railway.
- **DATABASE_URL** and **REDIS_URL**: If Postgres and Redis are Railway plugins in the same project, you can use **Variable References** (e.g. `${{Postgres.DATABASE_URL}}`) instead of pasting values.
- **NEXT_PUBLIC_API_URL**: Must be the **public** URL of your API (e.g. `https://xxx.up.railway.app`). No trailing slash.
- Use **production** Clerk keys (`pk_live_`, `sk_live_`) for the deployed web app.
- **Knowledge base (ChromaDB)**: If **CHROMA_API_KEY** is set, the API uses **ChromaDB Cloud** and your knowledge base persists across redeploys. If not set, vectors are stored in `chroma_data/` on the API; on Railway that is ephemeral, so the index can be lost on redeploy (use Chroma Cloud or re-ingest after each deploy).
