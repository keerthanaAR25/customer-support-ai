"""
Multi-provider LLM wrapper. Every agent still just calls generate(...) or
generate_stream(...) — the active provider is chosen entirely by the
LLM_PROVIDER env var, so agent code never has to change when you swap
providers.

Supported: anthropic | groq | gemini | ollama

IMPORTANT: LLM_MODEL must match whichever provider you select, e.g.:
  LLM_PROVIDER=anthropic -> LLM_MODEL=claude-sonnet-4-6
  LLM_PROVIDER=groq      -> LLM_MODEL=llama-3.3-70b-versatile
  LLM_PROVIDER=gemini    -> LLM_MODEL=gemini-1.5-flash
  LLM_PROVIDER=ollama    -> LLM_MODEL is ignored; OLLAMA_MODEL is used instead
"""
from typing import Iterator
from backend.core.config import settings

_clients = {}  # cached per-provider client instances


def reset_client_cache(provider: str | None = None) -> None:
    """Called by the admin Model Selector after switching LLM_PROVIDER/LLM_MODEL
    at runtime, so a stale cached client (holding the old API key/provider)
    isn't reused. Clears one provider's cached client, or all if none given."""
    if provider:
        _clients.pop(provider, None)
    else:
        _clients.clear()


# ---------------------------------------------------------------------------
# Non-streaming implementations
# ---------------------------------------------------------------------------
def _generate_anthropic(system_prompt, user_prompt, max_tokens, temperature, top_p) -> str:
    import anthropic
    if "anthropic" not in _clients:
        _clients["anthropic"] = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    client = _clients["anthropic"]

    response = client.messages.create(
        model=settings.LLM_MODEL, max_tokens=max_tokens, temperature=temperature, top_p=top_p,
        system=system_prompt, messages=[{"role": "user", "content": user_prompt}],
    )
    return "".join(block.text for block in response.content if block.type == "text").strip()


def _generate_groq(system_prompt, user_prompt, max_tokens, temperature, top_p) -> str:
    from groq import Groq
    if "groq" not in _clients:
        _clients["groq"] = Groq(api_key=settings.GROQ_API_KEY)
    client = _clients["groq"]

    response = client.chat.completions.create(
        model=settings.LLM_MODEL, max_tokens=max_tokens, temperature=temperature, top_p=top_p,
        messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
    )
    return (response.choices[0].message.content or "").strip()


def _generate_gemini(system_prompt, user_prompt, max_tokens, temperature, top_p) -> str:
    import google.generativeai as genai
    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel(settings.LLM_MODEL, system_instruction=system_prompt)

    response = model.generate_content(
        user_prompt,
        generation_config={"temperature": temperature, "max_output_tokens": max_tokens, "top_p": top_p},
    )
    return (response.text or "").strip()


def _generate_ollama(system_prompt, user_prompt, max_tokens, temperature, top_p) -> str:
    import requests
    resp = requests.post(
        f"{settings.OLLAMA_BASE_URL}/api/chat",
        json={
            "model": settings.OLLAMA_MODEL,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            "stream": False,
            "options": {"temperature": temperature, "top_p": top_p, "num_predict": max_tokens},
        },
        timeout=120,
    )
    resp.raise_for_status()
    return (resp.json().get("message", {}).get("content") or "").strip()


_PROVIDERS = {
    "anthropic": _generate_anthropic,
    "groq": _generate_groq,
    "gemini": _generate_gemini,
    "ollama": _generate_ollama,
}


# ---------------------------------------------------------------------------
# Streaming implementations (bonus: token-by-token responses)
# Each yields plain text chunks as they arrive from the provider.
# ---------------------------------------------------------------------------
def _stream_anthropic(system_prompt, user_prompt, max_tokens, temperature, top_p) -> Iterator[str]:
    import anthropic
    if "anthropic" not in _clients:
        _clients["anthropic"] = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    client = _clients["anthropic"]

    with client.messages.stream(
        model=settings.LLM_MODEL, max_tokens=max_tokens, temperature=temperature, top_p=top_p,
        system=system_prompt, messages=[{"role": "user", "content": user_prompt}],
    ) as stream:
        yield from stream.text_stream


def _stream_groq(system_prompt, user_prompt, max_tokens, temperature, top_p) -> Iterator[str]:
    from groq import Groq
    if "groq" not in _clients:
        _clients["groq"] = Groq(api_key=settings.GROQ_API_KEY)
    client = _clients["groq"]

    stream = client.chat.completions.create(
        model=settings.LLM_MODEL, max_tokens=max_tokens, temperature=temperature, top_p=top_p,
        messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


def _stream_gemini(system_prompt, user_prompt, max_tokens, temperature, top_p) -> Iterator[str]:
    import google.generativeai as genai
    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel(settings.LLM_MODEL, system_instruction=system_prompt)

    response = model.generate_content(
        user_prompt,
        generation_config={"temperature": temperature, "max_output_tokens": max_tokens, "top_p": top_p},
        stream=True,
    )
    for chunk in response:
        if chunk.text:
            yield chunk.text


def _stream_ollama(system_prompt, user_prompt, max_tokens, temperature, top_p) -> Iterator[str]:
    import requests
    import json as _json
    resp = requests.post(
        f"{settings.OLLAMA_BASE_URL}/api/chat",
        json={
            "model": settings.OLLAMA_MODEL,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            "stream": True,
            "options": {"temperature": temperature, "top_p": top_p, "num_predict": max_tokens},
        },
        timeout=120,
        stream=True,
    )
    resp.raise_for_status()
    for line in resp.iter_lines():
        if not line:
            continue
        data = _json.loads(line)
        content = data.get("message", {}).get("content", "")
        if content:
            yield content


_STREAM_PROVIDERS = {
    "anthropic": _stream_anthropic,
    "groq": _stream_groq,
    "gemini": _stream_gemini,
    "ollama": _stream_ollama,
}


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------
def generate(system_prompt: str, user_prompt: str, max_tokens: int = None,
             temperature: float = 0.4, top_p: float = None) -> str:
    """Single-turn generation used by agents for RAG-grounded answers,
    intent classification, summaries, and translations."""
    provider = settings.LLM_PROVIDER
    if provider not in _PROVIDERS:
        raise ValueError(f"Unknown LLM_PROVIDER '{provider}'. Must be one of: {', '.join(_PROVIDERS)}")
    fn = _PROVIDERS[provider]
    try:
        return fn(system_prompt, user_prompt, max_tokens or settings.LLM_MAX_TOKENS,
                   temperature, top_p if top_p is not None else settings.GENERATION_TOP_P)
    except Exception as e:
        raise RuntimeError(f"LLM call failed (provider={provider}, model={settings.LLM_MODEL}): {e}") from e


def generate_stream(system_prompt: str, user_prompt: str, max_tokens: int = None,
                     temperature: float = 0.4, top_p: float = None) -> Iterator[str]:
    """Token-by-token generation (bonus: streaming responses). Used only for
    the final, user-visible answer — intent detection, RAG retrieval, and
    routing all still run normally (blocking) before this is called, since
    the router needs their results to decide which agent(s) to invoke."""
    provider = settings.LLM_PROVIDER
    if provider not in _STREAM_PROVIDERS:
        raise ValueError(f"Unknown LLM_PROVIDER '{provider}'. Must be one of: {', '.join(_STREAM_PROVIDERS)}")
    fn = _STREAM_PROVIDERS[provider]
    try:
        yield from fn(system_prompt, user_prompt, max_tokens or settings.LLM_MAX_TOKENS,
                      temperature, top_p if top_p is not None else settings.GENERATION_TOP_P)
    except Exception as e:
        raise RuntimeError(f"LLM streaming call failed (provider={provider}, model={settings.LLM_MODEL}): {e}") from e


def generate_with_history(system_prompt: str, history: list[dict], max_tokens: int = None) -> str:
    """Multi-turn generation using conversation memory (Module 8).
    Flattens history into a single user turn for providers whose SDKs we're
    calling in single-turn mode here; swap in native multi-turn calls per
    provider if you need long multi-turn threads beyond what history_snippet
    already gives agents."""
    transcript = "\n".join(f"{m['role']}: {m['content']}" for m in history[:-1])
    latest = history[-1]["content"] if history else ""
    combined_user_prompt = f"Conversation so far:\n{transcript}\n\nLatest message:\n{latest}" if transcript else latest
    return generate(system_prompt, combined_user_prompt, max_tokens)
