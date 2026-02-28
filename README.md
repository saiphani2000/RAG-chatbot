# SupportCopilot

Production-style MVP for an AI-powered support chatbot with RAG, citations, and escalation handling.

## Architecture

- **apps/web**: Next.js 14 (App Router) + TypeScript + Tailwind + Clerk
- **apps/api**: FastAPI + SQLModel + Postgres (pgvector) + Redis/Celery

## Local Setup

**📖 Choose your setup guide:**
- **[SETUP.md](./SETUP.md)** - Using Docker (Postgres + Redis locally)
- **[SETUP_RAILWAY.md](./SETUP_RAILWAY.md)** - Using Railway (cloud Postgres + Redis)

### Quick Start (with Railway)

```bash
# 1. Get Railway connection strings (see SETUP_RAILWAY.md)
# 2. Setup API
cd apps/api
pip install -e .
# Edit .env - add Railway URLs + OPENAI_API_KEY
python -c "from app.database import init_db; init_db()"
uvicorn main:app --reload --port 8000

# 3. Start Celery (new terminal)
cd apps/api
celery -A app.celery_app worker -l info

# 4. Setup Web (new terminal)
cd apps/web
npm install
# Edit .env.local - add Clerk keys
npm run dev
```

Open http://localhost:3000

### Get API Keys

- **OpenAI**: https://platform.openai.com/api-keys
- **Clerk** (auth): https://clerk.com → Create app → API Keys
- **Railway URLs**: https://railway.app → Your Project → Variables

## Environment Variables

### API

| Variable | Description | Default |
|----------|-------------|---------|
| DATABASE_URL | Postgres connection string | postgresql://supportcopilot:supportcopilot_dev@localhost:5432/supportcopilot |
| REDIS_URL | Redis connection string | redis://localhost:6379/0 |
| OPENAI_API_KEY | OpenAI API key | (required) |
| SMTP_HOST | SMTP server for escalation emails | |
| SMTP_PORT | SMTP port | 587 |
| SMTP_USER / SMTP_PASSWORD | SMTP auth | |
| SMTP_FROM_EMAIL | From address for emails | sabhisheksagar200@gmail.com |
| SLACK_WEBHOOK_URL | Slack webhook for escalation notifications | |
| RATE_LIMIT_PER_MINUTE | Per-org rate limit | 60 |
| STRIPE_SECRET_KEY | Stripe API key for billing | |
| STRIPE_WEBHOOK_SECRET | Stripe webhook signing secret | |
| STRIPE_PRICE_STARTER | Stripe Price ID for Starter $2/mo | |
| STRIPE_PRICE_PRO_MONTHLY | Stripe Price ID for Pro $50/mo | |
| STRIPE_PRICE_PRO_ANNUAL | Stripe Price ID for Pro $500/yr | |

### Web

| Variable | Description |
|----------|-------------|
| NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY | Clerk publishable key |
| CLERK_SECRET_KEY | Clerk secret key |
| NEXT_PUBLIC_API_URL | API base URL (e.g. http://localhost:8000) |

## Run Commands

```bash
# Start infra
docker-compose up -d

# API
cd apps/api && uvicorn main:app --reload --port 8000

# Celery
cd apps/api && celery -A app.celery_app worker -l info

# Web
cd apps/web && npm run dev
```

## Features

1. **Org & Auth**: Clerk auth, organizations, org membership (owner/admin). Data scoped by org_id.

2. **Knowledge ingestion**:
   - Website URL: crawl domain (depth=2), extract text, chunk (500–800 tokens, overlap), embed, store in ChromaDB.
   - Manual FAQ: Q/A items as chunks.
   - Celery background tasks. Source status: pending/processing/ready/failed.

3. **Chat API** (`POST /chat`):
   - Vector search topK=8, filtered by org_id.
   - Context pack with chunk text, source title, url, chunk_id.
   - Answer only from context, citations required, escalation when insufficient.
   - Prompt injection filter.

4. **Conversations**: Saved in Postgres with citations JSON.

5. **Escalation**: Email (SMTP) or Slack webhook on escalation.

6. **Dashboard**: Overview, Sources, Conversations, Escalations, Settings, Evals.

7. **Widget**: Embeddable at `/widget/[orgId]`. Copy iframe from Settings.

8. **Evals**: Create datasets (question + expected keywords), run evals, score groundedness and keyword presence.

## Deployment Notes

- Use managed Postgres with pgvector (e.g. Neon, Supabase, RDS).
- Use managed Redis (e.g. Upstash, Redis Cloud).
- Run Celery workers on a separate process/container.
- Set CORS origins in the API for your production domain.
- Configure Clerk for production domain.
- Use Alembic for migrations in production (MVP uses `create_all`).

## Tests

```bash
cd apps/api
pip install -e ".[dev]"
pytest
```

## API Endpoints

- `GET /health` – Health check
- `POST /chat` – Chat with RAG
- `POST /sources/website` – Add website source
- `POST /sources/faq` – Add FAQ source
- `GET /sources` – List sources
- `GET /conversations` – List conversations
- `GET /conversations/{id}` – Get conversation
- `GET /escalations` – List escalations
- `PATCH /escalations/{id}` – Update escalation status
- `GET /organizations/by-clerk/{id}` – Get/create org by Clerk
- `GET /organizations/by-user/{id}` – Get/create org by user
- `GET /dashboard/overview` – Dashboard stats
- `POST /evals/run` – Run evals
- `GET /evals/runs/{id}` – Get eval results
