"""
Prompt Editor (bonus): lets an admin edit each specialized agent's persona
prompt at runtime from the Admin Dashboard, without redeploying code.

Stored in a JSON file next to the vector store (not the SQL database) so
it survives restarts without requiring a schema change. Falls back to the
agent's original hardcoded `persona_prompt` (defined in code) if no
override has been saved yet — so nothing breaks if this file is deleted.
"""
import json
import os
import threading

from backend.core.config import settings

_STORE_PATH = os.path.join(os.path.dirname(settings.VECTORSTORE_DIR), "prompt_overrides.json")
_lock = threading.Lock()
_cache: dict | None = None


def _load() -> dict:
    global _cache
    if _cache is not None:
        return _cache
    with _lock:
        if os.path.exists(_STORE_PATH):
            try:
                with open(_STORE_PATH, "r", encoding="utf-8") as f:
                    _cache = json.load(f)
            except (json.JSONDecodeError, OSError):
                _cache = {}
        else:
            _cache = {}
    return _cache


def get_override(agent_name: str) -> str | None:
    return _load().get(agent_name)


def set_override(agent_name: str, prompt_text: str) -> None:
    data = _load()
    data[agent_name] = prompt_text
    with _lock:
        os.makedirs(os.path.dirname(_STORE_PATH), exist_ok=True)
        with open(_STORE_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)


def reset_override(agent_name: str) -> None:
    data = _load()
    if agent_name in data:
        del data[agent_name]
        with _lock:
            with open(_STORE_PATH, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)


def all_overrides() -> dict:
    return dict(_load())
