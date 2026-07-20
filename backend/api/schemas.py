from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# ---------- Auth ----------
class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_name: str
    is_admin: bool


# ---------- Chat ----------
class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None       # public session_uid; omit to start a new session
    language: Optional[str] = None          # force a language; otherwise auto-detected


class ChatResponse(BaseModel):
    session_id: str
    reply: str
    agents_invoked: List[str]
    intents: List[str]
    sources: List[str]
    sentiment: str
    handed_off_to_human: bool
    ticket_id: Optional[str] = None
    language: str


class FeedbackRequest(BaseModel):
    session_id: str
    rating: int
    comment: Optional[str] = None


# ---------- Conversation History (bonus: rename/pin/delete/search chats) ----------
class SessionListItem(BaseModel):
    session_uid: str
    title: str
    pinned: bool
    started_at: datetime
    last_message_preview: str
    message_count: int


class SessionRenameRequest(BaseModel):
    title: str


class SessionPinRequest(BaseModel):
    pinned: bool


# ---------- Admin ----------
class TicketOut(BaseModel):
    ticket_uid: str
    category: str
    subject: str
    priority: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class KBFileOut(BaseModel):
    filename: str
    domain: str
    chunks_indexed: int


class AnalyticsSummary(BaseModel):
    total_conversations: int
    total_messages: int
    agent_usage: dict
    avg_satisfaction: Optional[float]
    open_tickets: int
    escalated_sessions: int
    sentiment_breakdown: dict
    # --- Enterprise analytics additions (all additive, computed from
    #     existing tables/services — no schema changes) ---
    resolution_rate: Optional[float] = None
    avg_response_time_ms: Optional[float] = None
    p95_response_time_ms: Optional[float] = None
    conversation_volume: List[dict] = []
    top_questions: List[dict] = []
    active_users_7d: int = 0
    kb_coverage: List[dict] = []
    hourly_heatmap: List[dict] = []
    agent_radar: List[dict] = []


# ---------- System / Admin (bonus: enterprise admin panel) ----------
class SystemStatusOut(BaseModel):
    llm_provider: str
    llm_model: str
    llm_key_configured: bool
    embedding_model: str
    vector_db_chunks: int
    database_url_type: str  # "sqlite" | "postgres" | "other" — never the full URL (may contain creds)


class ModelUpdateRequest(BaseModel):
    llm_provider: Optional[str] = None
    llm_model: Optional[str] = None


class GenerationParamsOut(BaseModel):
    temperature: float
    top_p: float
    max_tokens: int


class GenerationParamsUpdateRequest(BaseModel):
    temperature: Optional[float] = None
    top_p: Optional[float] = None
    max_tokens: Optional[int] = None


class PromptOut(BaseModel):
    agent_name: str
    current_prompt: str
    is_override: bool


class PromptUpdateRequest(BaseModel):
    prompt_text: str


class LogEntryOut(BaseModel):
    type: str        # "ticket" | "session" | "escalation"
    message: str
    timestamp: datetime


class TicketWhatsAppRequest(BaseModel):
    phone_number: str  # E.164 format, e.g. "+14155551234" — admin enters this
                        # ad-hoc per notification, not stored on User (avoids a
                        # schema change for a rarely-used admin action)