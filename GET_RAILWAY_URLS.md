# Get Your Railway Connection URLs

Your DATABASE_URL is incomplete. Here's how to fix it:

## Step 1: Get Postgres URL from Railway

1. Go to https://railway.app and sign in
2. Click on your **Postgres** service
3. Go to the **Variables** tab
4. Find and copy the **DATABASE_URL** 

It should look like this:
```
postgresql://postgres:PASSWORD@HOSTNAME.railway.app:PORT/railway
```

For example:
```
postgresql://postgres:abc123xyz@containers-us-west-XX.railway.app:5432/railway
```

## Step 2: Update Your .env File

Edit `d:\RAG\apps\api\.env` line 2 and replace with your full DATABASE_URL.

## Current Issues in Your .env:

❌ **DATABASE_URL** (line 2): Missing host and port
```
postgres://postgres:chc8jlygdkgfmr8nkri1th4fywjnu1y8@:/railway
```

✅ **REDIS_URL** (line 8): Looks good!
```
redis://default:ZtrobgYHvhWZZgiAvwbeqqbJSqkjxlbU@mainline.proxy.rlwy.net:42249
```

✅ **OPENAI_API_KEY** (line 11): Configured

## What It Should Look Like:

```env
DATABASE_URL=postgresql://postgres:chc8jlygdkgfmr8nkri1th4fywjnu1y8@HOSTNAME:PORT/railway
```

Replace `HOSTNAME:PORT` with the actual values from Railway.
