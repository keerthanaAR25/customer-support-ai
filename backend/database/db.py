"""
Database engine and session management (SQLAlchemy).
Uses SQLite by default so the project runs with zero external services;
swap DATABASE_URL in .env for Postgres/MySQL in production.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from backend.core.config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a DB session and closes it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create all tables. Called once on app startup."""
    from backend.models import user, conversation, ticket, feedback  # noqa: F401 (register models)
    Base.metadata.create_all(bind=engine)
