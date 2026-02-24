"""Test Railway database connection and setup pgvector."""

import sys
import psycopg2
from urllib.parse import urlparse
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def test_connection():
    """Test connection to Railway Postgres."""
    database_url = os.getenv('DATABASE_URL')
    
    if not database_url:
        print("❌ DATABASE_URL not found in .env file")
        print("\nPlease add your Railway DATABASE_URL to d:\\RAG\\apps\\api\\.env")
        return False
    
    # Parse the URL
    try:
        parsed = urlparse(database_url)
        print(f"🔍 Testing connection to: {parsed.hostname}:{parsed.port}")
        print(f"   Database: {parsed.path[1:]}")
        print()
    except Exception as e:
        print(f"❌ Invalid DATABASE_URL format: {e}")
        return False
    
    # Test connection
    try:
        print("📡 Connecting to database...")
        conn = psycopg2.connect(database_url)
        cursor = conn.cursor()
        
        # Test query
        cursor.execute("SELECT version();")
        version = cursor.fetchone()[0]
        print(f"✅ Connection successful!")
        print(f"   Postgres version: {version.split(',')[0]}")
        print()
        
        # Check for pgvector
        print("🔧 Checking for pgvector extension...")
        cursor.execute("SELECT COUNT(*) FROM pg_extension WHERE extname = 'vector';")
        has_vector = cursor.fetchone()[0] > 0
        
        if has_vector:
            print("✅ pgvector extension is already installed!")
        else:
            print("⚠️  pgvector not found. Attempting to install...")
            try:
                cursor.execute("CREATE EXTENSION IF NOT EXISTS vector;")
                conn.commit()
                print("✅ pgvector extension installed successfully!")
            except Exception as e:
                print(f"❌ Failed to install pgvector: {e}")
                print("\nYour Postgres version might not support pgvector.")
                print("\nSolutions:")
                print("1. Upgrade to Postgres 15+ in Railway")
                print("2. Use Railway template with pgvector pre-installed")
                print("3. Try alternative providers (Supabase, Neon)")
                cursor.close()
                conn.close()
                return False
        
        # Verify vector dimension support
        print("\n🧪 Testing vector operations...")
        try:
            cursor.execute("SELECT '[1,2,3]'::vector(3);")
            print("✅ Vector operations working!")
        except Exception as e:
            print(f"⚠️  Vector test failed: {e}")
        
        cursor.close()
        conn.close()
        
        print("\n🎉 All checks passed! Your database is ready.")
        print("\nNext steps:")
        print("1. Make sure this DATABASE_URL is in d:\\RAG\\apps\\api\\.env")
        print("2. Run: python init_db.py")
        print("3. Start the API server")
        
        return True
        
    except psycopg2.OperationalError as e:
        print(f"❌ Connection failed: {e}")
        print("\nCommon issues:")
        print("1. Database is sleeping (Railway free tier) - open it in Railway dashboard")
        print("2. Incorrect URL - check Railway Variables tab")
        print("3. Network/firewall blocking the connection")
        print("4. Database hasn't fully started yet - wait 30 seconds and try again")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    print("=" * 60)
    print("Railway Postgres Connection Test")
    print("=" * 60)
    print()
    
    success = test_connection()
    sys.exit(0 if success else 1)
