"""Application configuration from environment variables."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings."""

    # Database
    database_url: str = "postgresql://supportcopilot:supportcopilot_dev@localhost:5432/supportcopilot"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # OpenAI
    openai_api_key: str = ""

    # Clerk (for API validation - web validates, API can optionally verify)
    clerk_secret_key: str = ""

    # API
    api_base_url: str = "http://localhost:8000"
    web_app_url: str = ""  # Dashboard URL for Slack/email links (e.g. https://app.example.com)

    # Notifications
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "sabhisheksagar200@gmail.com"
    escalation_owner_email: str = ""  # Owner email for escalation notifications (fallback)
    slack_webhook_url: str = ""

    # Rate limiting
    rate_limit_per_minute: int = 60

    # Stripe billing
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_starter: str = ""   # Price ID for Starter $2/mo (optional; default plan is starter without Stripe)
    stripe_price_pro_monthly: str = ""
    stripe_price_pro_annual: str = ""

    # ChromaDB Cloud (optional). If set, use Chroma Cloud instead of local chroma_data/
    chroma_api_key: str = ""
    chroma_tenant: str = ""
    chroma_database: str = ""

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache
def get_settings() -> Settings:
    return Settings()
