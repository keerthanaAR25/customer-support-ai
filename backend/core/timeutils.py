"""
Fixes a real, verified bug: every timestamp in this app is written with
datetime.now(timezone.utc), but SQLite silently drops timezone info on
storage/retrieval — SQLAlchemy hands back a naive datetime that LOOKS
correct in Python but serializes to JSON without a timezone designator
(e.g. "2026-07-19T14:15:05" instead of "2026-07-19T14:15:05+00:00").

JavaScript's `new Date(...)` treats a timezone-less ISO string as LOCAL
time, not UTC — so a timestamp that was actually 14:15 UTC gets displayed
as if it were 14:15 in the browser's own timezone, silently shifting every
displayed time by the user's UTC offset.

Use ensure_utc()/utc_iso() at every point a DB timestamp is serialized into
an API response.
"""
from datetime import datetime, timezone


def ensure_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def utc_iso(dt: datetime | None) -> str | None:
    fixed = ensure_utc(dt)
    return fixed.isoformat() if fixed else None