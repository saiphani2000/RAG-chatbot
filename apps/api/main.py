"""SupportCopilot API - FastAPI main application."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import chat, sources, conversations, escalations, organizations, evals, dashboard, analytics, billing


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SupportCopilot API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router)
app.include_router(sources.router)
app.include_router(conversations.router)
app.include_router(escalations.router)
app.include_router(organizations.router)
app.include_router(evals.router)
app.include_router(dashboard.router)
app.include_router(analytics.router)
app.include_router(billing.router)


@app.get("/health")
def health():
    return {"status": "ok"}
