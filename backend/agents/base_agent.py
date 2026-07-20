"""
Base class for all specialized agents (Module 5).
Encapsulates the shared RAG -> LLM generation pattern so each specialized
agent only needs to define its persona / system prompt and domain filter.
"""
from backend.core.llm_client import generate, generate_stream
from backend.core.config import settings
from backend.rag.retriever import retrieve, build_context_block
from backend.services import prompt_store


class BaseAgent:
    name: str = "base"
    domain: str = "general"           # used to bias RAG retrieval
    _default_persona_prompt: str = "You are a helpful customer support agent."

    @property
    def persona_prompt(self) -> str:
        """Prompt Editor (bonus): admin-saved override takes priority over
        the hardcoded default, so agent personas can be tuned live without
        a redeploy. Falls back to the original code-defined prompt."""
        return prompt_store.get_override(self.name) or self._default_persona_prompt

    def build_system_prompt(self, context_block: str, language: str = "en") -> str:
        lang_instruction = (
            f"Respond in the customer's language (ISO code: {language})."
            if language != "en" else "Respond in English."
        )
        return f"""{self.persona_prompt}

You must ground your answer in the COMPANY DOCUMENTS context below whenever it is relevant.
If the context does not contain the answer, say so honestly and offer to escalate to a human
agent rather than making something up. Be concise, empathetic, and solution-oriented.
{lang_instruction}

--- COMPANY DOCUMENTS CONTEXT ---
{context_block}
--- END CONTEXT ---
"""

    def _build_prompts(self, message: str, language: str, history_snippet: str):
        """Shared setup for both respond() and stream_answer() — retrieval +
        prompt assembly is identical either way, only the final generation
        call differs (blocking vs. token-by-token)."""
        hits = retrieve(message, domain=self.domain)
        context_block = build_context_block(hits)
        system_prompt = self.build_system_prompt(context_block, language)
        user_prompt = message if not history_snippet else (
            f"Recent conversation so far:\n{history_snippet}\n\nCustomer's latest message:\n{message}"
        )
        sources = sorted({h["source"] for h in hits if h.get("source")})
        return system_prompt, user_prompt, sources

    def respond(self, message: str, language: str = "en", history_snippet: str = "") -> dict:
        system_prompt, user_prompt, sources = self._build_prompts(message, language, history_snippet)

        # Settings page (bonus): temperature/top_p are read live from settings
        # on every call, so an admin's change takes effect on the very next
        # message — no restart needed (max_tokens likewise via LLM_MAX_TOKENS).
        answer = generate(
            system_prompt, user_prompt,
            temperature=settings.GENERATION_TEMPERATURE, top_p=settings.GENERATION_TOP_P,
        )
        return {"agent": self.name, "answer": answer, "sources": sources}

    def stream_answer(self, message: str, language: str = "en", history_snippet: str = ""):
        """Streaming variant (bonus) — yields text chunks as they arrive.
        Returns (chunk_generator, sources) so the caller has sources
        immediately without waiting for generation to finish."""
        system_prompt, user_prompt, sources = self._build_prompts(message, language, history_snippet)
        chunks = generate_stream(
            system_prompt, user_prompt,
            temperature=settings.GENERATION_TEMPERATURE, top_p=settings.GENERATION_TOP_P,
        )
        return chunks, sources
