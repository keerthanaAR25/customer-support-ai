const API_BASE = "/api";

function authHeaders() {
  const token = localStorage.getItem("nova_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

// ---- Auth ----
export const login = (email, password) =>
  request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });

export const register = (name, email, password) =>
  request("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) });

export const me = () => request("/auth/me");

// ---- Chat ----
export const sendMessage = (message, sessionId, language) =>
  request("/chat", {
    method: "POST",
    body: JSON.stringify({ message, session_id: sessionId, language }),
  });

/**
 * Streaming chat (bonus: token-by-token responses) via Server-Sent Events.
 * Native EventSource only supports GET, and this needs a POST body, so this
 * uses fetch() + a manual ReadableStream reader instead.
 *
 * `onChunk(text)` fires for each streamed token/fragment.
 * `onDone(metadata)` fires once, with the same metadata shape /api/chat returns
 * (session_id, agents_invoked, intents, sources, sentiment, etc).
 * `onError(message)` fires if the stream fails.
 * Returns an AbortController so the caller can cancel an in-flight stream.
 */
export function streamMessage(message, sessionId, language, { onChunk, onDone, onError }) {
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ message, session_id: sessionId, language }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        onError?.(`Request failed (${res.status})`);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE frames are separated by a blank line; each frame is "data: <json>"
        const frames = buffer.split("\n\n");
        buffer = frames.pop(); // keep the last (possibly incomplete) frame in the buffer

        for (const frame of frames) {
          const line = frame.trim();
          if (!line.startsWith("data: ")) continue;
          const payload = JSON.parse(line.slice(6));

          if (payload.type === "chunk") onChunk?.(payload.text);
          else if (payload.type === "done") onDone?.(payload);
          else if (payload.type === "error") onError?.(payload.message);
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") onError?.(err.message);
    }
  })();

  return controller;
}

export const getHistory = (sessionId) => request(`/chat/history/${sessionId}`);

export const sendFeedback = (sessionId, rating, comment) =>
  request("/chat/feedback", {
    method: "POST",
    body: JSON.stringify({ session_id: sessionId, rating, comment }),
  });

// ---- Conversation history (bonus: list/rename/pin/delete/search chats) ----
export const listConversations = (search) =>
  request(`/chat/sessions${search ? `?search=${encodeURIComponent(search)}` : ""}`);

export const renameConversation = (sessionUid, title) =>
  request(`/chat/sessions/${sessionUid}/rename`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });

export const pinConversation = (sessionUid, pinned) =>
  request(`/chat/sessions/${sessionUid}/pin`, {
    method: "PATCH",
    body: JSON.stringify({ pinned }),
  });

export const deleteConversation = (sessionUid) =>
  request(`/chat/sessions/${sessionUid}`, { method: "DELETE" });

export const emailTranscript = (sessionUid) =>
  request(`/chat/sessions/${sessionUid}/email-transcript`, { method: "POST" });

export const notifyTicketWhatsApp = (ticketUid, phoneNumber) =>
  request(`/admin/tickets/${ticketUid}/notify-whatsapp`, {
    method: "POST",
    body: JSON.stringify({ phone_number: phoneNumber }),
  });

// ---- Admin ----
export const listKbFiles = () => request("/admin/knowledge-base/files");
export const kbStats = () => request("/admin/knowledge-base/stats");
export const reindexAll = () => request("/admin/knowledge-base/reindex-all", { method: "POST" });
export const deleteKbFile = (filename) =>
  request(`/admin/knowledge-base/files/${encodeURIComponent(filename)}`, { method: "DELETE" });

export const uploadKbFile = async (file) => {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/admin/knowledge-base/upload`, {
    method: "POST",
    headers: { ...authHeaders() },
    body: form,
  });
  if (!res.ok) throw new Error("Upload failed");
  return res.json();
};

export const listTickets = (status) =>
  request(`/admin/tickets${status ? `?status=${status}` : ""}`);

export const updateTicketStatus = (ticketUid, status) =>
  request(`/admin/tickets/${ticketUid}/status?status=${status}`, { method: "PATCH" });

export const sessionSummary = (sessionUid) =>
  request(`/admin/sessions/${sessionUid}/summary`);

// ---- Admin: System Status / Model Selector / Prompt Editor / Logs (new) ----
export const systemStatus = () => request("/admin/system/status");

export const updateModel = (llmProvider, llmModel) =>
  request("/admin/system/model", {
    method: "PATCH",
    body: JSON.stringify({ llm_provider: llmProvider, llm_model: llmModel }),
  });

export const listPrompts = () => request("/admin/system/prompts");

export const updatePrompt = (agentName, promptText) =>
  request(`/admin/system/prompts/${agentName}`, {
    method: "PATCH",
    body: JSON.stringify({ prompt_text: promptText }),
  });

export const resetPrompt = (agentName) =>
  request(`/admin/system/prompts/${agentName}`, { method: "DELETE" });

export const activityLogs = (limit = 25) => request(`/admin/system/logs?limit=${limit}`);

export const getGenerationParams = () => request("/admin/system/generation-params");

export const updateGenerationParams = (params) =>
  request("/admin/system/generation-params", {
    method: "PATCH",
    body: JSON.stringify(params),
  });

// ---- Analytics ----
export const analyticsSummary = () => request("/analytics/summary");