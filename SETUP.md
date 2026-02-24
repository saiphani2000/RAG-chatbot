# Local Setup Guide

## Prerequisites

- **Node.js** 18+ (download from https://nodejs.org)
- **Python** 3.11+ (download from https://python.org)
- **Docker Desktop** (download from https://docker.com/products/docker-desktop)
- **OpenAI API Key** (get from https://platform.openai.com/api-keys)
- **Clerk Account** (sign up at https://clerk.com - free tier available)

## Step-by-Step Setup

### 1. Start Infrastructure (Postgres + Redis)

Open a terminal and run:

```bash
cd d:\RAG
docker-compose up -d
```

Verify services are running:
```bash
docker ps
```

You should see `supportcopilot-postgres` and `supportcopilot-redis` containers.

### 2. Setup API (FastAPI Backend)

Open a new terminal:

```bash
cd d:\RAG\apps\api

# Install Python dependencies
pip install -e .

# Create .env file
copy .env.example .env
```

**Edit `apps/api/.env`** and add your OpenAI key:
```env
DATABASE_URL=postgresql://supportcopilot:supportcopilot_dev@localhost:5432/supportcopilot
REDIS_URL=redis://localhost:6379/0
OPENAI_API_KEY=sk-proj-your-actual-openai-key-here

# Optional: for escalation notifications
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=support@supportcopilot.local
SLACK_WEBHOOK_URL=
```

**Initialize the database:**
```bash
python -c "from app.database import init_db; init_db()"
```

You should see output showing tables being created.

**Start the API server:**
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at http://localhost:8000

Test it: Open http://localhost:8000/health in your browser - you should see `{"status":"ok"}`

### 3. Start Celery Worker

Open a **new terminal** (keep the API running):

```bash
cd d:\RAG\apps\api
celery -A app.celery_app worker -l info
```

Keep this running. You'll see logs when background tasks (website crawling, FAQ ingestion) are processed.

### 4. Get Clerk Keys

1. Go to https://clerk.com and sign up (free)
2. Create a new application (choose any name, e.g., "SupportCopilot Dev")
3. On the dashboard, click **API Keys** in the left sidebar
4. Copy both keys:
   - `Publishable key` (starts with `pk_test_...`)
   - `Secret key` (starts with `sk_test_...`)

### 5. Setup Web (Next.js Dashboard)

Open a **new terminal**:

```bash
cd d:\RAG\apps\web

# Install dependencies
npm install

# Create .env.local
copy .env.local.example .env.local
```

**Edit `apps/web/.env.local`** and paste your Clerk keys:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_actual_key_here
CLERK_SECRET_KEY=sk_test_your_actual_key_here
NEXT_PUBLIC_API_URL=http://localhost:8000
```

**Start the dev server:**
```bash
npm run dev
```

The web app will be available at http://localhost:3000

### 6. First Time Access

1. Open http://localhost:3000 in your browser
2. Click **Sign Up**
3. Create an account (Clerk handles this)
4. You'll be redirected to the dashboard

## Verify Everything Works

### Test Knowledge Ingestion

1. In the dashboard, go to **Sources**
2. Click **Add Website URL**
3. Enter:
   - Name: `Test Docs`
   - URL: `https://docs.python.org/3/tutorial/`
4. Click **Add**
5. Watch the status change from `pending` → `processing` → `ready` (takes 30-60 seconds)
6. Check the Celery terminal - you'll see crawling logs

### Test Chat

In your browser console or use curl:

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d "{
    \"org_id\": \"your-org-id-from-dashboard\",
    \"user_message\": \"What is Python?\",
    \"visitor_id\": \"test-visitor\"
  }"
```

You should get a response with citations.

### Test Widget

1. Go to **Settings** in the dashboard
2. Copy the iframe snippet
3. Create a test HTML file and open it in a browser
4. The chat widget should appear and work

## Common Issues

### Port Already in Use

If port 5432 or 6379 is already in use:
```bash
# Stop docker services
docker-compose down

# Edit docker-compose.yml to use different ports
# Change "5432:5432" to "5433:5432" for postgres
# Update DATABASE_URL in .env accordingly
```

### Database Connection Error

```bash
# Check postgres is running
docker ps

# Restart postgres
docker-compose restart postgres

# Check logs
docker logs supportcopilot-postgres
```

### Celery Not Processing Tasks

```bash
# Check Redis is running
docker ps

# Restart Celery worker (Ctrl+C then restart)
cd apps/api
celery -A app.celery_app worker -l info
```

### Next.js Build Errors

```bash
cd apps/web
rm -rf node_modules package-lock.json
npm install
```

## Running Tests

```bash
cd d:\RAG\apps\api
pytest tests/ -v
```

All tests should pass.

## Stopping Services

```bash
# Stop web (Ctrl+C in web terminal)
# Stop API (Ctrl+C in API terminal)
# Stop Celery (Ctrl+C in Celery terminal)

# Stop Docker services
docker-compose down

# To completely reset (deletes all data)
docker-compose down -v
```

## Next Steps

- Add more knowledge sources (websites, FAQs)
- Test conversations and escalations
- Create eval datasets
- Customize the widget appearance
- Configure Slack webhook for escalation notifications
