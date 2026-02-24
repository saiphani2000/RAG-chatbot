#!/bin/bash

# Script to test Railway database connection and enable pgvector

echo "🔍 Testing Railway Postgres connection..."
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL not found in environment"
    echo ""
    echo "Please run this script like:"
    echo '  export DATABASE_URL="postgresql://postgres:PASSWORD@HOST:PORT/railway"'
    echo "  ./test_railway_connection.sh"
    exit 1
fi

echo "DATABASE_URL found!"
echo ""

# Test basic connection
echo "📡 Testing connection..."
psql "$DATABASE_URL" -c "SELECT version();" 2>&1

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Connection successful!"
    echo ""
    
    # Check if pgvector is installed
    echo "🔧 Checking for pgvector extension..."
    PGVECTOR_CHECK=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM pg_extension WHERE extname = 'vector';")
    
    if [ "$PGVECTOR_CHECK" -eq "1" ]; then
        echo "✅ pgvector extension is already installed!"
    else
        echo "⚠️  pgvector not found. Attempting to install..."
        psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS vector;" 2>&1
        
        if [ $? -eq 0 ]; then
            echo "✅ pgvector extension installed successfully!"
        else
            echo "❌ Failed to install pgvector. Your Postgres version might not support it."
            echo ""
            echo "Solutions:"
            echo "1. Upgrade to Postgres 15+ in Railway"
            echo "2. Use Railway template with pgvector pre-installed"
            echo "3. Try alternative providers (Supabase, Neon)"
        fi
    fi
    
    echo ""
    echo "🎉 All done! You can now use this DATABASE_URL in your .env file"
else
    echo ""
    echo "❌ Connection failed!"
    echo ""
    echo "Common issues:"
    echo "1. Database is sleeping (Railway free tier) - open it in Railway dashboard"
    echo "2. Incorrect URL - check Railway Variables tab"
    echo "3. Network/firewall blocking the connection"
fi
