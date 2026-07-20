"""
BONUS: AI-generated conversation summaries.

Produces a short summary of a session — used for: handoff briefings to
human agents, ticket descriptions, and the admin/analytics dashboard.
"""
from backend.core.llm_client import generate

SUMMARY_SYSTEM_PROMPT = """Summarize this customer support conversation in 3-4 sentences for a
human support agent who is about to take over. Include: the customer's core issue, what has
already been tried/answered, the customer's emotional state, and any open action items.
Be factual and concise. Do not add greetings."""


def summarize_conversation(messages: list[dict]) -> str:
    """`messages` is a list of {role, content} dicts in chronological order."""
    if not messages:
        return "No conversation history yet."
    transcript = "\n".join(f"{m['role'].upper()}: {m['content']}" for m in messages)
    return generate(SUMMARY_SYSTEM_PROMPT, transcript, max_tokens=300, temperature=0.2)
