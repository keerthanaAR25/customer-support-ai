"""
BONUS: Admin dashboard to update the knowledge base + manage tickets
+ enterprise system status, live model selector, prompt editor, activity log.
"""
import os
import shutil
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session as DBSession

from backend.database.db import get_db
from backend.core.deps import require_admin
from backend.core.config import settings
from backend.core import llm_client
from backend.models.user import User
from backend.models.ticket import Ticket
from backend.models.conversation import Session as ChatSession
from backend.rag.ingest import ingest_file, ingest_knowledge_base
from backend.vectorstore import chroma_store
from backend.services.summary_service import summarize_conversation
from backend.services.memory_service import get_full_transcript
from backend.services import prompt_store
from backend.api.schemas import ModelUpdateRequest, PromptUpdateRequest, GenerationParamsUpdateRequest, TicketWhatsAppRequest
from backend.agents.router import AGENT_MAP
from backend.core.timeutils import ensure_utc, utc_iso

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.post("/knowledge-base/upload")
async def upload_kb_file(file: UploadFile = File(...), admin: User = Depends(require_admin)):
    """Upload a new policy/FAQ document and immediately index it into the vector DB."""
    os.makedirs(settings.KNOWLEDGE_BASE_DIR, exist_ok=True)
    dest_path = os.path.join(settings.KNOWLEDGE_BASE_DIR, file.filename)
    with open(dest_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    result = ingest_file(dest_path)
    return {"ok": True, "indexed": result}


@router.post("/knowledge-base/reindex-all")
def reindex_all(admin: User = Depends(require_admin)):
    results = ingest_knowledge_base()
    return {"ok": True, "files": results}


@router.get("/knowledge-base/stats")
def kb_stats(admin: User = Depends(require_admin)):
    return chroma_store.collection_stats()


@router.get("/knowledge-base/files")
def list_kb_files(admin: User = Depends(require_admin)):
    kb_dir = settings.KNOWLEDGE_BASE_DIR
    if not os.path.isdir(kb_dir):
        return {"files": []}
    return {"files": sorted(os.listdir(kb_dir))}


@router.delete("/knowledge-base/files/{filename}")
def delete_kb_file(filename: str, admin: User = Depends(require_admin)):
    path = os.path.join(settings.KNOWLEDGE_BASE_DIR, filename)
    if os.path.exists(path):
        os.remove(path)
    chroma_store.delete_by_source(filename)
    return {"ok": True}


@router.get("/tickets")
def list_tickets(status: str | None = None, db: DBSession = Depends(get_db),
                  admin: User = Depends(require_admin)):
    q = db.query(Ticket)
    if status:
        q = q.filter(Ticket.status == status)
    tickets = q.order_by(Ticket.created_at.desc()).all()

    # Join to expose session_uid (public ID) alongside each ticket, so the
    # admin UI can link a ticket to its "View AI summary" action without a
    # second round-trip. Ticket.session_id already existed — this just
    # surfaces it; no schema change.
    session_ids = [t.session_id for t in tickets if t.session_id]
    sessions_by_pk = {
        s.id: s.session_uid
        for s in db.query(ChatSession).filter(ChatSession.id.in_(session_ids)).all()
    } if session_ids else {}

    return {"tickets": [
        {"ticket_uid": t.ticket_uid, "category": t.category, "subject": t.subject,
         "priority": t.priority, "status": t.status, "created_at": str(t.created_at),
         "session_uid": sessions_by_pk.get(t.session_id)}
        for t in tickets
    ]}


@router.patch("/tickets/{ticket_uid}/status")
def update_ticket_status(ticket_uid: str, status: str, db: DBSession = Depends(get_db),
                          admin: User = Depends(require_admin)):
    ticket = db.query(Ticket).filter(Ticket.ticket_uid == ticket_uid).first()
    if not ticket:
        return {"ok": False, "error": "not found"}
    ticket.status = status
    db.commit()
    return {"ok": True}


@router.post("/tickets/{ticket_uid}/notify-whatsapp")
def notify_ticket_whatsapp(ticket_uid: str, payload: TicketWhatsAppRequest,
                            db: DBSession = Depends(get_db), admin: User = Depends(require_admin)):
    """WhatsApp integration (bonus) — this backend capability existed
    (notification_service.send_whatsapp_message) but was never actually
    called anywhere. Wires it to a real, reachable admin action: notify a
    customer about their ticket via WhatsApp. No phone field exists on User
    by design (avoids a schema change), so the admin enters it per-use."""
    from backend.services.notification_service import send_whatsapp_message

    ticket = db.query(Ticket).filter(Ticket.ticket_uid == ticket_uid).first()
    if not ticket:
        return {"ok": False, "error": "ticket not found"}

    to_number = payload.phone_number if payload.phone_number.startswith("whatsapp:") \
        else f"whatsapp:{payload.phone_number}"
    body = (
        f"Nova Support: update on your ticket ({ticket.category}, priority {ticket.priority}). "
        f"Status: {ticket.status}. \"{ticket.subject}\""
    )
    sent = send_whatsapp_message(to_number, body)

    return {
        "ok": True,
        "sent": sent,
        "message": "WhatsApp message sent." if sent else "Twilio isn't configured, so this was logged instead of sent (dev mode).",
    }


@router.get("/sessions/{session_uid}/summary")
def session_summary(session_uid: str, db: DBSession = Depends(get_db),
                     admin: User = Depends(require_admin)):
    """AI-generated conversation summary for a human agent taking over (bonus)."""
    session = db.query(ChatSession).filter(ChatSession.session_uid == session_uid).first()
    if not session:
        return {"summary": None}
    transcript = get_full_transcript(db, session.id)
    summary = summarize_conversation(transcript)
    session.summary = summary
    db.commit()
    return {"summary": summary}


# ---------------------------------------------------------------------------
# Enterprise admin: System Status, Model Selector, Prompt Editor, Activity Log
# All new/additive endpoints — nothing above this line was changed.
# ---------------------------------------------------------------------------

@router.get("/system/status")
def system_status(admin: User = Depends(require_admin)):
    key_by_provider = {
        "anthropic": settings.ANTHROPIC_API_KEY,
        "groq": settings.GROQ_API_KEY,
        "gemini": settings.GEMINI_API_KEY,
        "ollama": "local",  # no key required
    }
    db_type = (
    "SQLite"
    if settings.DATABASE_URL.startswith("sqlite")
    else "PostgreSQL"
    if settings.DATABASE_URL.startswith("postgres")
    else "Unknown"
    )
    return {
        "llm_provider": settings.LLM_PROVIDER,
        "llm_model": settings.LLM_MODEL,
        "llm_key_configured": bool(key_by_provider.get(settings.LLM_PROVIDER)),
        "embedding_model": settings.EMBEDDING_MODEL,
        "vector_db_chunks": chroma_store.collection_stats()["total_chunks"],
        "database_url_type": db_type,
    }


@router.patch("/system/model")
def update_model(payload: ModelUpdateRequest, admin: User = Depends(require_admin)):
    """Live model/provider switch — updates in-memory settings only (does not
    persist to .env, resets on restart). Lets an admin try a different Groq
    model or switch providers without redeploying."""
    old_provider = settings.LLM_PROVIDER
    if payload.llm_provider:
        if payload.llm_provider not in ("anthropic", "groq", "gemini", "ollama"):
            raise HTTPException(status_code=400, detail="Unknown provider")
        settings.LLM_PROVIDER = payload.llm_provider
    if payload.llm_model:
        settings.LLM_MODEL = payload.llm_model

    if payload.llm_provider and payload.llm_provider != old_provider:
        llm_client.reset_client_cache(old_provider)

    return {"ok": True, "llm_provider": settings.LLM_PROVIDER, "llm_model": settings.LLM_MODEL}


@router.get("/system/generation-params")
def get_generation_params(admin: User = Depends(require_admin)):
    return {
        "temperature": settings.GENERATION_TEMPERATURE,
        "top_p": settings.GENERATION_TOP_P,
        "max_tokens": settings.LLM_MAX_TOKENS,
    }


@router.patch("/system/generation-params")
def update_generation_params(payload: GenerationParamsUpdateRequest, admin: User = Depends(require_admin)):
    """Settings page (bonus): live temperature/top_p/max_tokens tuning.
    In-memory only — add the same values to .env to persist across restarts.
    Only affects customer-facing agent replies (see base_agent.py), not
    internal deterministic calls like intent detection."""
    if payload.temperature is not None:
        if not 0 <= payload.temperature <= 2:
            raise HTTPException(status_code=400, detail="temperature must be between 0 and 2")
        settings.GENERATION_TEMPERATURE = payload.temperature
    if payload.top_p is not None:
        if not 0 < payload.top_p <= 1:
            raise HTTPException(status_code=400, detail="top_p must be between 0 and 1")
        settings.GENERATION_TOP_P = payload.top_p
    if payload.max_tokens is not None:
        if not 64 <= payload.max_tokens <= 8192:
            raise HTTPException(status_code=400, detail="max_tokens must be between 64 and 8192")
        settings.LLM_MAX_TOKENS = payload.max_tokens

    return {
        "ok": True,
        "temperature": settings.GENERATION_TEMPERATURE,
        "top_p": settings.GENERATION_TOP_P,
        "max_tokens": settings.LLM_MAX_TOKENS,
    }


@router.get("/system/prompts")
def list_prompts(admin: User = Depends(require_admin)):
    seen = {}
    for agent in AGENT_MAP.values():
        seen[agent.name] = agent
    overrides = prompt_store.all_overrides()
    return {
        "prompts": [
            {
                "agent_name": agent.name,
                "current_prompt": agent.persona_prompt,
                "is_override": agent.name in overrides,
            }
            for agent in seen.values()
        ]
    }


@router.patch("/system/prompts/{agent_name}")
def update_prompt(agent_name: str, payload: PromptUpdateRequest, admin: User = Depends(require_admin)):
    valid_names = {a.name for a in AGENT_MAP.values()}
    if agent_name not in valid_names:
        raise HTTPException(status_code=404, detail="Unknown agent")
    prompt_store.set_override(agent_name, payload.prompt_text)
    return {"ok": True}


@router.delete("/system/prompts/{agent_name}")
def reset_prompt(agent_name: str, admin: User = Depends(require_admin)):
    prompt_store.reset_override(agent_name)
    return {"ok": True}


@router.get("/system/logs")
def activity_logs(limit: int = 25, db: DBSession = Depends(get_db), admin: User = Depends(require_admin)):
    """Real activity feed built from existing Ticket + Session tables —
    no separate logging infrastructure required."""
    entries = []

    for t in db.query(Ticket).order_by(Ticket.created_at.desc()).limit(limit).all():
        entries.append({
            "type": "ticket",
            "message": f"Ticket created — {t.category} ({t.priority}): {t.subject}",
            "timestamp": ensure_utc(t.created_at),
        })

    for s in db.query(ChatSession).filter(ChatSession.handed_off_to_human == True).order_by(  # noqa: E712
        ChatSession.started_at.desc()
    ).limit(limit).all():
        entries.append({
            "type": "escalation",
            "message": f"Session {s.session_uid[:8]} escalated to a human specialist",
            "timestamp": ensure_utc(s.started_at),
        })

    entries.sort(key=lambda e: e["timestamp"], reverse=True)
    return {"logs": entries[:limit]}