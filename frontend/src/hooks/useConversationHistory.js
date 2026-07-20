import { useState, useCallback, useEffect } from "react";
import * as api from "../services/api";

/**
 * Conversation history (bonus): list/rename/pin/delete/search past chats.
 * Only meaningful for logged-in users. `enabled` gates the actual fetches —
 * pass `false` for guests so this never calls the (auth-gated) API at all,
 * instead of firing a request that's guaranteed to 401.
 */
export function useConversationHistory(enabled = true) {
  const [conversations, setConversations] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(enabled);

  const refresh = useCallback(async (searchTerm) => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await api.listConversations(searchTerm ?? search);
      setConversations(res.sessions);
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, [search, enabled]);

  useEffect(() => {
    if (enabled) refresh();
  }, [enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => refresh(search), 250); // debounce search
    return () => clearTimeout(t);
  }, [search, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const rename = useCallback(async (sessionUid, title) => {
    await api.renameConversation(sessionUid, title);
    setConversations((prev) => prev.map((c) => (c.session_uid === sessionUid ? { ...c, title } : c)));
  }, []);

  const togglePin = useCallback(async (sessionUid, pinned) => {
    await api.pinConversation(sessionUid, pinned);
    await refresh();
  }, [refresh]);

  const remove = useCallback(async (sessionUid) => {
    await api.deleteConversation(sessionUid);
    setConversations((prev) => prev.filter((c) => c.session_uid !== sessionUid));
  }, []);

  return { conversations, loading, search, setSearch, refresh, rename, togglePin, remove };
}