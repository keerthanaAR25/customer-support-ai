import { useEffect, useRef, useState, useCallback } from "react";
import ExportMenu from "./ExportMenu";
import ShareMenu from "./ShareMenu";
import { useAuth } from "../hooks/useAuth";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import VoiceButton from "./VoiceButton";
import VoiceControlBar from "./VoiceControls";
import FeedbackStars from "./FeedbackStars";
import { useChat } from "../hooks/useChat";
import { useVoice } from "../hooks/useVoice";

const LANGUAGES = [
  { code: "auto", label: "Auto-detect", sttLocale: "en-US" },
  { code: "en", label: "English", sttLocale: "en-US" },
  { code: "es", label: "Español", sttLocale: "es-ES" },
  { code: "fr", label: "Français", sttLocale: "fr-FR" },
  { code: "hi", label: "हिन्दी", sttLocale: "hi-IN" },
  { code: "ta", label: "தமிழ்", sttLocale: "ta-IN" },
  { code: "de", label: "Deutsch", sttLocale: "de-DE" },
];

export default function ChatWindow({ chat: externalChat }) {
  const internalChat = useChat();
  const { user } = useAuth();
  const {
    messages, send, isTyping, sessionId, handedOff, language, setLanguage,
    resetSession, regenerate, exportChat,
  } = externalChat || internalChat;
  const [draft, setDraft] = useState("");
  const listRef = useRef(null);

  const handleTranscript = useCallback((t) => setDraft((d) => (d ? d + " " + t : t)), []);
  const voice = useVoice(handleTranscript);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!draft.trim()) return;
    send(draft);
    setDraft("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const lastAssistantIndex = [...messages].map((m) => m.role).lastIndexOf("assistant");
  const lastAssistant = lastAssistantIndex >= 0 ? messages[lastAssistantIndex] : null;
  const sttLocale = LANGUAGES.find((l) => l.code === language)?.sttLocale || "en-US";

  return (
    <div className="chat-page">
      <div className="topbar" style={{ padding: "0" }}>
        <div className="topbar-title">Nova Support Assistant</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select className="lang-select" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          <ExportMenu onExport={exportChat} disabled={!messages.length} />
          <ShareMenu messages={messages} sessionId={sessionId} isLoggedIn={!!user} />
          <button className="btn" onClick={resetSession}>New chat</button>
        </div>
      </div>

      {handedOff && (
        <div className="handoff-banner">
          🟠 A human specialist has been looped in and will follow up shortly. You can keep chatting with the AI assistant in the meantime.
        </div>
      )}

      <div className="message-list" ref={listRef}>
        {messages.length === 0 && (
          <div style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 40, textAlign: "center" }}>
            Ask about billing, technical issues, product features, or anything else —
            I'll route you to the right specialist automatically.
          </div>
        )}
        {messages.map((m, i) => (
          <MessageBubble
            key={i}
            message={m}
            sessionId={sessionId}
            isLast={i === lastAssistantIndex}
            onRegenerate={i === lastAssistantIndex ? regenerate : undefined}
          />
        ))}
        {isTyping && <TypingIndicator />}
      </div>

      {lastAssistant && !isTyping && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <FeedbackStars sessionId={sessionId} />
          <VoiceControlBar text={lastAssistant.content} voice={voice} />
        </div>
      )}

      <div className="composer">
        <VoiceButton
          isRecording={voice.isRecording}
          onStart={() => voice.startRecording(sttLocale)}
          onStop={voice.stopRecording}
          sttSupported={voice.sttSupported}
        />
        <textarea
          rows={1}
          placeholder="Type your message..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="send-btn" onClick={handleSend} disabled={!draft.trim()} aria-label="Send message">
          ➤
        </button>
      </div>
    </div>
  );
}