"""
Lightweight response-time tracking for the Analytics Dashboard.

Deliberately in-memory (not persisted to the DB) — a durable, queryable
history of every request's latency would need a new column on `Message`
or a dedicated metrics table, which we're skipping since it wasn't
"absolutely required" for this feature to work. This resets on server
restart; that's a known, accepted tradeoff, not a bug.
"""
from collections import deque
import threading

_lock = threading.Lock()
_durations_ms = deque(maxlen=200)  # rolling window of the last 200 requests


def record(duration_ms: float) -> None:
    with _lock:
        _durations_ms.append(duration_ms)


def average_ms() -> float | None:
    with _lock:
        if not _durations_ms:
            return None
        return round(sum(_durations_ms) / len(_durations_ms), 1)


def p95_ms() -> float | None:
    with _lock:
        if not _durations_ms:
            return None
        ordered = sorted(_durations_ms)
        idx = int(len(ordered) * 0.95)
        idx = min(idx, len(ordered) - 1)
        return round(ordered[idx], 1)


def sample_count() -> int:
    with _lock:
        return len(_durations_ms)
