# ChromaDB Setup - Much Simpler! 🎉

Great choice switching to ChromaDB! Here's why it's easier:

## Benefits of ChromaDB

✅ **No pgvector needed** - Works with any Postgres or even SQLite  
✅ **Runs locally** - No external database for vectors  
✅ **Persistent storage** - Data saved to disk automatically  
✅ **Fast setup** - Just install and run  
✅ **Perfect for MVP** - Can scale later if needed

## How It Works

- **Postgres/SQLite**: Stores metadata (orgs, users, conversations, documents, etc.)
- **ChromaDB**: Stores vector embeddings (runs locally, saves to `chroma_data/` folder)
- **Redis**: For Celery task queue

## Setup Steps

### 1. Install Dependencies

```powershell
cd d:\RAG\apps\api
pip install chromadb
```

### 2. Choose Your Database

#### Option A: Use SQLite (Easiest for testing)
Your `.env` is already set to SQLite:
```env
DATABASE_URL=sqlite:///./supportcopilot.db
```

#### Option B: Use Railway Postgres (Production)
If you have Railway Postgres, update `.env`:
```env
DATABASE_URL=postgresql://postgres:PASSWORD@HOST:PORT/railway
```

**Note**: With ChromaDB, you don't need pgvector anymore! Any Postgres works.

### 3. Initialize Database

```powershell
cd d:\RAG\apps\api
C:\Users\sabhi\miniconda3\python.exe init_db.py
```

This creates:
- Database tables in Postgres/SQLite
- `chroma_data/` folder for vector storage

### 4. Start the Services

```powershell
# Terminal 1 - API Server
cd d:\RAG\apps\api
C:\Users\sabhi\miniconda3\python.exe -m uvicorn main:app --reload --port 8000

# Terminal 2 - Celery Worker
cd d:\RAG\apps\api
C:\Users\sabhi\miniconda3\python.exe -m celery -A app.celery_app worker -l info

# Terminal 3 - Web App
cd d:\RAG\apps\web
npm install
# Add Clerk keys to .env.local first!
npm run dev
```

## What Changed

### Before (pgvector):
```python
# Needed special Postgres with pgvector extension
# Embeddings stored in Postgres Vector column
# Complex setup on Railway
```

### After (ChromaDB):
```python
# Works with any Postgres or SQLite
# Embeddings stored in ChromaDB (local files)
# Simple setup - just works!
```

## Data Storage

Your data is stored in:
- **`supportcopilot.db`** (SQLite) or Railway Postgres - metadata
- **`chroma_data/`** - vector embeddings
- Both are in `d:\RAG\apps\api\` folder

## Production Deployment

For production, you can:
1. **Use ChromaDB Cloud (recommended)** — Set `CHROMA_API_KEY` (and optionally `CHROMA_TENANT`, `CHROMA_DATABASE`) on your API service. The app will use Chroma Cloud instead of local `chroma_data/`, so your knowledge base persists across deploys (e.g. on Railway). See [Chroma Cloud](https://www.trychroma.com/) and `RAILWAY_ENV_VARIABLES.md`.
2. **Keep ChromaDB local** — Deploy the `chroma_data` folder with your app (or use a volume so it persists).
3. **Self-host Chroma Server** — Run ChromaDB as a separate service.

For MVP, local ChromaDB is fine; for production on Railway, use ChromaDB Cloud so data isn’t lost on redeploy.

## Verifying It Works

After starting the API, test it:

```powershell
# Check health endpoint
curl http://localhost:8000/health

# Check ChromaDB initialized
# You should see a chroma_data/ folder created
dir chroma_data
```

## Next Steps

1. **Add your Clerk keys** to `d:\RAG\apps\web\.env.local`
2. Start all three services (API, Celery, Web)
3. Open http://localhost:3000
4. Sign up and start adding knowledge sources!

## Troubleshooting

**ChromaDB folder not created?**
- It's created when you first add a knowledge source
- The folder will appear at `d:\RAG\apps\api\chroma_data\`

**Want to reset vectors?**
- Just delete the `chroma_data/` folder
- ChromaDB will recreate it

**Need Railway Postgres?**
- Only for metadata (not vectors)
- Can start with SQLite and migrate later

You're all set! ChromaDB is much simpler. 🚀
