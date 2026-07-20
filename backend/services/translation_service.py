"""
BONUS: Multilingual conversations.

Detects the customer's language and, since every specialized agent already
accepts a `language` parameter and answers directly in that language via the
LLM (see base_agent.py), this service is mainly responsible for:
  1. Language detection on incoming messages.
  2. Explicit translation utility (used e.g. to translate knowledge-base
     snippets or ticket descriptions for a human agent who reads English).
"""
from langdetect import detect, DetectorFactory, LangDetectException
from backend.core.llm_client import generate

DetectorFactory.seed = 0  # deterministic detection

TRANSLATE_SYSTEM_PROMPT = (
    "You are a precise translator for a customer support system. "
    "Translate the given text to {target_lang}. Respond with ONLY the translation, "
    "no notes, no quotation marks."
)


def detect_language(text: str) -> str:
    try:
        return detect(text)
    except LangDetectException:
        return "en"


def translate(text: str, target_lang: str = "en") -> str:
    if not text.strip():
        return text
    system_prompt = TRANSLATE_SYSTEM_PROMPT.format(target_lang=target_lang)
    return generate(system_prompt, text, max_tokens=600, temperature=0.0)
