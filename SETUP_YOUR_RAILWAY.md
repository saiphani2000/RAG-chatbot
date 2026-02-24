# Your Railway Setup - Quick Fix Needed

## Current Status

✅ **Postgres** - Already configured correctly!
```
DATABASE_URL=postgresql://postgres:...@ballast.proxy.rlwy.net:29200/railway
```

⚠️ **Redis** - Needs public URL (currently has internal URL)

## Fix Redis URL

Your current Redis URL uses `redis.railway.internal` which only works when running INSIDE Railway. For local development, you need the **public** URL.

### Get Public Redis URL from Railway:

1. Go to https://railway.app
2. Open your project
3. Click on your **Redis** service
4. Go to **Variables** tab
5. Look for one of these variables:
   - `REDIS_PUBLIC_URL` (if it exists)
   - `REDIS_URL` (check if it has a public hostname)
   - Or look for **Public Networking** section and construct the URL

### What to Look For:

The URL should look like:
```
redis://default:PASSWORD@containers-us-west-XXX.railway.app:PORT
```

**NOT** (this is internal only):
```
redis://default:PASSWORD@redis.railway.internal:6379
```

### Update Your .env

Once you get the public URL, update `d:\RAG\apps\api\.env` line 5:

```env
REDIS_URL=redis://default:ZtrobgYHvhWZZgiAvwbeqqbJSqkjxlbU@containers-us-west-XXX.railway.app:XXXX
```

## If Redis Doesn't Have Public Access

If your Redis doesn't have a public URL exposed:

1. In Railway Redis service → **Settings** → **Networking**
2. Enable **Public Networking** or **TCP Proxy**
3. Railway will generate a public URL
4. Copy that URL and update your `.env`

## Rest of Setup (After Fixing Redis)

Once Redis URL is fixed, continue with setup:

```powershell
# 1. Install API dependencies
cd d:\RAG\apps\api
pip install -e .

# 2. Initialize database (creates tables in Railway Postgres)
python -c "from app.database import init_db; init_db()"

# 3. Start API
uvicorn main:app --reload --port 8000

# In a NEW terminal:
# 4. Start Celery worker
cd d:\RAG\apps\api
celery -A app.celery_app worker -l info
```

Then setup the web app - see [SETUP_RAILWAY.md](./SETUP_RAILWAY.md) step 4.

## Verification

After fixing Redis, test the connection:

```powershell
# Install redis-cli if needed: pip install redis
python -c "import redis; r = redis.from_url('YOUR_REDIS_URL'); print(r.ping())"
```

Should print `True` if connection works!
