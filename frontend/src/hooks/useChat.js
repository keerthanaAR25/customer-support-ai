import { useState, useCallback, useEffect, useRef } from "react";
import * as api from "../services/api";

const SESSION_KEY = "nova_session_id";

export function useChat() {
  const [messages, setMessages] = useState([]); // {role, content, agents, sources, sentiment, ticketId}
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(SESSION_KEY) || null);
  const [isTyping, setIsTyping] = useState(false);
  const [handedOff, setHandedOff] = useState(false);
  const [language, setLanguage] = useState("en");
  const activeStreamRef = useRef(null); // AbortController for the in-flight stream, if any

  useEffect(() => {
    if (sessionId) {
      api.getHistory(sessionId).then((res) => {
        if (res.messages?.length) {
          setMessages(res.messages.map((m) => ({ role: m.role, content: m.content })));
        }
      }).catch(() => {});
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Shared streaming implementation used by both send() and regenerate(). */
  const streamAndAppend = useCallback((text) => {
    return new Promise((resolve) => {
      let firstChunkReceived = false;

      const controller = api.streamMessage(text, sessionId, language === "auto" ? null : language, {
        onChunk: (chunk) => {
          if (!firstChunkReceived) {
            firstChunkReceived = true;
            setIsTyping(false);
            setMessages((prev) => [...prev, { role: "assistant", content: chunk }]);
          } else {
            setMessages((prev) => {
              const next = [...prev];
              next[next.length - 1] = { ...next[next.length - 1], content: next[next.length - 1].content + chunk };
              return next;
            });
          }
        },
        onDone: (meta) => {
          if (!sessionId) {
            setSessionId(meta.session_id);
            localStorage.setItem(SESSION_KEY, meta.session_id);
          }
          setHandedOff(meta.handed_off_to_human);
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = {
              ...last,
              agents: meta.agents_invoked,
              intents: meta.intents,
              sources: meta.sources,
              sentiment: meta.sentiment,
              ticketId: meta.ticket_id,
              language: meta.language,
            };
            return next;
          });
          setIsTyping(false);
          resolve(true);
        },
        onError: () => {
          setIsTyping(false);
          resolve(false); // signal the caller to fall back to non-streaming
        },
      });
      activeStreamRef.current = controller;
    });
  }, [sessionId, language]);

  const sendNonStreaming = useCallback(async (text) => {
    try {
      const res = await api.sendMessage(text, sessionId, language === "auto" ? null : language);
      if (!sessionId) {
        setSessionId(res.session_id);
        localStorage.setItem(SESSION_KEY, res.session_id);
      }
      setHandedOff(res.handed_off_to_human);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant", content: res.reply, agents: res.agents_invoked, intents: res.intents,
          sources: res.sources, sentiment: res.sentiment, ticketId: res.ticket_id, language: res.language,
        },
      ]);
    } catch (e) {
      setMessages((prev) => [...prev, { role: "assistant", content: `⚠️ ${e.message}` }]);
    } finally {
      setIsTyping(false);
    }
  }, [sessionId, language]);

  const send = useCallback(async (text) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setIsTyping(true);
    const streamedOk = await streamAndAppend(text);
    if (!streamedOk) await sendNonStreaming(text); // graceful fallback if SSE fails/unsupported
  }, [streamAndAppend, sendNonStreaming]);

  const regenerate = useCallback(async () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;
    setMessages((prev) => {
      const idx = prev.map((m) => m.role).lastIndexOf("assistant");
      return idx === -1 ? prev : prev.slice(0, idx);
    });
    setIsTyping(true);
    const streamedOk = await streamAndAppend(lastUserMsg.content);
    if (!streamedOk) await sendNonStreaming(lastUserMsg.content);
  }, [messages, streamAndAppend, sendNonStreaming]);

  const exportChat = useCallback(async (format) => {
    const { exportConversation } = await import("../utils/conversationExport");
    await exportConversation(format, messages, sessionId);
  }, [messages, sessionId]);

  const resetSession = useCallback(() => {
    activeStreamRef.current?.abort();
    localStorage.removeItem(SESSION_KEY);
    setSessionId(null);
    setMessages([]);
    setHandedOff(false);
  }, []);

  const loadSession = useCallback(async (uid) => {
    activeStreamRef.current?.abort();
    setIsTyping(false);
    setMessages([]);
    try {
      const res = await api.getHistory(uid);
      setMessages((res.messages || []).map((m) => ({ role: m.role, content: m.content })));
      setSessionId(uid);
      localStorage.setItem(SESSION_KEY, uid);
      setHandedOff(false);
    } catch {
      /* leave chat empty if history fails to load */
    }
  }, []);

  return {
    messages, send, isTyping, sessionId, handedOff, language, setLanguage,
    resetSession, regenerate, exportChat, loadSession,
  };
}
