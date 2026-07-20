"""
Module 3 - Intent Detection Agent.

Classifies an incoming customer message into one or more of:
billing, refund, technical, product, complaint, faq

Uses the LLM as a zero-shot classifier and returns structured JSON with a
confidence score, which the Agent Router (Module 4) uses to decide whether
to route directly or ask a clarifying question / escalate.
"""
import json
import re
from backend.core.llm_client import generate

VALID_INTENTS = ["billing", "refund", "technical", "product", "complaint", "faq"]

SYSTEM_PROMPT = f"""You are the Intent Detection Agent for a customer support system.
Classify the customer's message into one or more of these categories: {", ".join(VALID_INTENTS)}.

Rules:
- A message can map to MULTIPLE categories (e.g. "I paid but my Premium plan is still locked"
  is both "billing" and "technical").
- "refund" is a sub-case of billing but should be flagged separately when refund/money-back is mentioned.
- Respond ONLY with valid JSON, no prose, no markdown fences, in this exact shape:
  {{"intents": ["billing", "technical"], "primary_intent": "billing", "confidence": 0.92, "reasoning": "short reason"}}
"""


def detect_intent(message: str) -> dict:
    raw = generate(SYSTEM_PROMPT, message, max_tokens=300, temperature=0.0)
    parsed = _safe_parse(raw)
    if parsed is None:
        # graceful fallback: keyword heuristic if the LLM output couldn't be parsed
        parsed = _keyword_fallback(message)
    parsed["intents"] = [i for i in parsed.get("intents", []) if i in VALID_INTENTS] or ["faq"]
    if parsed.get("primary_intent") not in VALID_INTENTS:
        parsed["primary_intent"] = parsed["intents"][0]
    return parsed


def _safe_parse(raw: str) -> dict | None:
    try:
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        return json.loads(match.group(0)) if match else None
    except (json.JSONDecodeError, AttributeError):
        return None


def _keyword_fallback(message: str) -> dict:
    m = message.lower()
    intents = []
    if any(w in m for w in ["refund", "money back", "reimburse"]):
        intents.append("refund")
    if any(w in m for w in ["pay", "invoice", "charge", "subscription", "bill"]):
        intents.append("billing")
    if any(w in m for w in ["error", "bug", "login", "password", "crash", "install", "not working", "locked"]):
        intents.append("technical")
    if any(w in m for w in ["price", "feature", "plan", "compare", "available"]):
        intents.append("product")
    if any(w in m for w in ["complaint", "angry", "terrible", "worst", "unacceptable", "disappointed"]):
        intents.append("complaint")
    if not intents:
        intents = ["faq"]
    return {"intents": intents, "primary_intent": intents[0], "confidence": 0.4,
            "reasoning": "keyword fallback (LLM parse failed)"}
