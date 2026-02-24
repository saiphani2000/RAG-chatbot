# Create Postgres with pgvector on Railway

Follow these steps to create a new Postgres database with pgvector support on Railway.

## Step 1: Create Postgres Database

1. Go to https://railway.app and sign in
2. Open your project (or create a new one)
3. Click **+ New** button
4. Select **Database** → **Add PostgreSQL**
5. Railway will create a new Postgres instance

## Step 2: Enable pgvector Extension

Once Postgres is created:

### Method 1: Using Railway Query Console
1. Click on your new **Postgres** service
2. Go to the **Query** tab
3. Run this SQL command:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
4. Click **Execute** or press Enter

### Method 2: Using psql (if you have it installed)
1. Get the connection string from Variables tab
2. Open terminal and run:
   ```bash
   psql "YOUR_DATABASE_URL_HERE"
   ```
3. Then run:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   \q
   ```

## Step 3: Get Connection URL

1. Stay in your **Postgres** service
2. Click the **Variables** tab
3. Look for these variables and copy them:
   - `DATABASE_URL` - This is what you need!
   - Or `DATABASE_PUBLIC_URL` (if DATABASE_URL uses internal hostname)

The URL should look like:
```
postgresql://postgres:LONG_PASSWORD@containers-us-west-XXX.railway.app:PORT/railway
```

## Step 4: Update Your .env File

1. Copy the full DATABASE_URL from Railway
2. Open `d:\RAG\apps\api\.env`
3. Replace line 2 with:
   ```env
   DATABASE_URL=postgresql://postgres:PASSWORD@containers-us-west-XXX.railway.app:PORT/railway
   ```

## Verify pgvector is Installed

After enabling the extension, verify it works:

```sql
-- In Railway Query console, run:
SELECT * FROM pg_extension WHERE extname = 'vector';
```

You should see a row with the vector extension.

## Important Notes

- **Railway Postgres 15+** has pgvector available by default
- **Railway Postgres 14** or older might not support pgvector - upgrade if needed
- The database might **sleep** on free tier - just viewing it wakes it up
- Make sure to use the **PUBLIC URL** (not internal hostname) for local development

## If pgvector is Not Available

If you get an error like "extension vector is not available", you have two options:

### Option 1: Use Railway Template (Recommended)
1. Delete current Postgres
2. Click **+ New** → **Template**
3. Search for "postgres pgvector" or "pgvector"
4. Deploy the template
5. Get the new DATABASE_URL

### Option 2: Alternative Providers with pgvector
- **Supabase**: https://supabase.com (has pgvector built-in)
- **Neon**: https://neon.tech (pgvector support)
- Both have free tiers and work great for this project!

## After Getting the URL

Once you have the correct DATABASE_URL:

1. Update `d:\RAG\apps\api\.env` with the new URL
2. Test connection:
   ```bash
   psql "YOUR_DATABASE_URL"
   ```
3. Then run the setup script again

Let me know once you have the DATABASE_URL and I'll continue with the setup!
