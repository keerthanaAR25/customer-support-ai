"""
Module 9 - Analytics Dashboard.
Number of conversations, agent usage, response time proxy, satisfaction score
+ enterprise additions: resolution rate, response time, conversation volume
trend, top questions, active users, knowledge-base coverage.

All additions are computed from existing tables (Session, Message, Ticket,
Feedback) or existing services (metrics_service, ChromaDB) — no schema
changes, no existing fields removed.
"""
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session as DBSession
from sqlalchemy import func

from backend.database.db import get_db
from backend.core.deps import require_admin
from backend.models.user import User
from backend.models.conversation import Session as ChatSession, Message
from backend.models.ticket import Ticket
from backend.models.feedback import Feedback
from backend.services import metrics_service
from backend.vectorstore import chroma_store

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/summary")
def summary(db: DBSession = Depends(get_db), admin: User = Depends(require_admin)):
    total_conversations = db.query(func.count(ChatSession.id)).scalar() or 0
    total_messages = db.query(func.count(Message.id)).scalar() or 0
    escalated_sessions = db.query(func.count(ChatSession.id)).filter(
        ChatSession.handed_off_to_human == True  # noqa: E712
    ).scalar() or 0
    open_tickets = db.query(func.count(Ticket.id)).filter(Ticket.status == "open").scalar() or 0

    avg_rating = db.query(func.avg(Feedback.rating)).scalar()

    agent_msgs = db.query(Message.agent).filter(Message.role == "assistant").all()
    agent_usage = Counter()
    for (agent_field,) in agent_msgs:
        if agent_field:
            for a in agent_field.split(","):
                agent_usage[a] += 1

    intent_msgs = db.query(Message.intent).filter(Message.intent.isnot(None)).all()
    intent_breakdown = Counter(i for (i,) in intent_msgs if i)

    sentiment_scores = [s for (s,) in db.query(Message.sentiment_score)
                         .filter(Message.sentiment_score.isnot(None)).all()]
    sentiment_breakdown = {
        "very_negative": sum(1 for s in sentiment_scores if s <= -0.5),
        "negative": sum(1 for s in sentiment_scores if -0.5 < s <= -0.05),
        "neutral": sum(1 for s in sentiment_scores if -0.05 < s < 0.05),
        "positive": sum(1 for s in sentiment_scores if 0.05 <= s < 0.5),
        "very_positive": sum(1 for s in sentiment_scores if s >= 0.5),
    }

    # --- Resolution rate: resolved+closed tickets / total tickets ---
    total_tickets = db.query(func.count(Ticket.id)).scalar() or 0
    resolved_tickets = db.query(func.count(Ticket.id)).filter(
        Ticket.status.in_(["resolved", "closed"])
    ).scalar() or 0
    resolution_rate = round((resolved_tickets / total_tickets) * 100, 1) if total_tickets else None

    # --- Response time (rolling in-memory average — see metrics_service) ---
    avg_response_time_ms = metrics_service.average_ms()
    p95_response_time_ms = metrics_service.p95_ms()

    # --- Conversation volume trend, last 14 days ---
    since = datetime.now(timezone.utc) - timedelta(days=14)
    recent_sessions = db.query(ChatSession.started_at).filter(ChatSession.started_at >= since).all()
    daily_counts = defaultdict(int)
    for (started_at,) in recent_sessions:
        daily_counts[started_at.strftime("%Y-%m-%d")] += 1
    conversation_volume = [
        {"date": (since + timedelta(days=i)).strftime("%Y-%m-%d"),
         "count": daily_counts.get((since + timedelta(days=i)).strftime("%Y-%m-%d"), 0)}
        for i in range(15)
    ]

    # --- Top questions: most frequent (normalized) user messages ---
    user_msgs = db.query(Message.content).filter(Message.role == "user").all()
    normalized = Counter(m.strip().lower() for (m,) in user_msgs if m and len(m.strip()) > 2)
    top_questions = [{"question": q, "count": c} for q, c in normalized.most_common(5)]

    # --- Active users, last 7 days ---
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    active_users_7d = db.query(func.count(func.distinct(ChatSession.user_id))).filter(
        ChatSession.started_at >= week_ago, ChatSession.user_id.isnot(None)
    ).scalar() or 0

    # --- Knowledge base coverage (document inventory, not per-conversation usage —
    #     tracking real per-conversation citations would need a new column on
    #     Message to store which sources were used per reply) ---
    try:
        kb_coverage = _kb_coverage()
    except Exception:
        kb_coverage = []

    # --- Hourly activity heatmap: day-of-week x hour-of-day, last 30 days ---
    hourly_heatmap = _hourly_heatmap(db)

    # --- Per-agent radar: volume vs. average sentiment handled ---
    agent_radar = _agent_radar(db, agent_usage)

    return {
        "total_conversations": total_conversations,
        "total_messages": total_messages,
        "agent_usage": dict(agent_usage),
        "intent_breakdown": dict(intent_breakdown),
        "avg_satisfaction": round(avg_rating, 2) if avg_rating else None,
        "open_tickets": open_tickets,
        "escalated_sessions": escalated_sessions,
        "sentiment_breakdown": sentiment_breakdown,
        "resolution_rate": resolution_rate,
        "avg_response_time_ms": avg_response_time_ms,
        "p95_response_time_ms": p95_response_time_ms,
        "conversation_volume": conversation_volume,
        "top_questions": top_questions,
        "active_users_7d": active_users_7d,
        "kb_coverage": kb_coverage,
        "hourly_heatmap": hourly_heatmap,
        "agent_radar": agent_radar,
    }


def _kb_coverage() -> list[dict]:
    """Chunk-count-per-document from ChromaDB metadata — a real inventory of
    what's actually indexed, grouped by source filename."""
    collection = chroma_store.get_collection()
    total = collection.count()
    if not total:
        return []
    data = collection.get(include=["metadatas"], limit=min(total, 5000))
    counts = Counter(m.get("source", "unknown") for m in data.get("metadatas", []))
    return [{"document": name, "chunks": count} for name, count in counts.most_common()]


DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def _hourly_heatmap(db: DBSession) -> list[dict]:
    """Real day-of-week x hour-of-day activity grid from Session.started_at,
    last 30 days. Returns a flat list of {day, hour, count} — the frontend
    reshapes it into a grid."""
    since = datetime.now(timezone.utc) - timedelta(days=30)
    rows = db.query(ChatSession.started_at).filter(ChatSession.started_at >= since).all()
    grid = defaultdict(int)
    for (started_at,) in rows:
        key = (started_at.weekday(), started_at.hour)  # 0=Monday
        grid[key] += 1
    return [
        {"day": DAY_NAMES[d], "hour": h, "count": grid.get((d, h), 0)}
        for d in range(7) for h in range(24)
    ]


def _agent_radar(db: DBSession, agent_usage: Counter) -> list[dict]:
    """Per-agent comparison: relative volume vs. average sentiment of the
    messages that agent handled, normalized 0-100 for the radar chart.
    Real data from the Message table (agent + sentiment_score columns),
    not fabricated — agents with no messages yet are simply omitted."""
    if not agent_usage:
        return []
    max_volume = max(agent_usage.values()) or 1
    results = []
    for agent_name, volume in agent_usage.items():
        # sentiment_score is stored on the *user* message, not the assistant
        # reply, so join via session/timestamp proximity isn't available —
        # instead we use the sentiment of the user message immediately
        # preceding each of this agent's replies within the same session.
        assistant_msgs = (
            db.query(Message)
            .filter(Message.role == "assistant", Message.agent.like(f"%{agent_name}%"))
            .all()
        )
        sentiments = []
        for am in assistant_msgs:
            prev_user_msg = (
                db.query(Message)
                .filter(Message.session_id == am.session_id, Message.role == "user",
                         Message.timestamp <= am.timestamp)
                .order_by(Message.timestamp.desc())
                .first()
            )
            if prev_user_msg and prev_user_msg.sentiment_score is not None:
                sentiments.append(prev_user_msg.sentiment_score)

        avg_sentiment = sum(sentiments) / len(sentiments) if sentiments else 0
        results.append({
            "agent": agent_name,
            "volume_score": round((volume / max_volume) * 100, 1),
            "sentiment_score": round((avg_sentiment + 1) / 2 * 100, 1),  # -1..1 -> 0..100
        })
    return results
