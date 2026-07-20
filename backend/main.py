"""
Multi-Agent AI Customer Support Assistant - Backend API Server entrypoint.

Run with:
    uvicorn backend.main:app --reload --port 8000
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.core.config import settings
from backend.database.db import init_db
from backend.api import routes_auth, routes_chat, routes_admin, routes_analytics

app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-Agent AI Customer Support Assistant using RAG and LLMs",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/")
def root():
    return {"status": "ok", "app": settings.APP_NAME}


@app.get("/api/health")
def health():
    return {"status": "healthy"}


app.include_router(routes_auth.router)
app.include_router(routes_chat.router)
app.include_router(routes_admin.router)
app.include_router(routes_analytics.router)
