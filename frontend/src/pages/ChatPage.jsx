import { useEffect } from "react";
import ChatWindow from "../components/ChatWindow";
import ConversationSidebar from "../components/ConversationSidebar";
import { useChat } from "../hooks/useChat";
import { useConversationHistory } from "../hooks/useConversationHistory";
import { useAuth } from "../hooks/useAuth";

export default function ChatPage() {
  const { user } = useAuth();
  const chat = useChat();
  const history = useConversationHistory(!!user);

  // Conversation history (bonus): refresh the sidebar list whenever the
  // active session changes — covers switching chats AND a brand-new
  // conversation being created by the first message in a fresh chat.
  useEffect(() => {
    if (user) history.refresh();
  }, [chat.sessionId, user]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ height: "100%", display: "flex" }}>
      {user && (
        <ConversationSidebar
          conversations={history.conversations}
          loading={history.loading}
          search={history.search}
          setSearch={history.setSearch}
          rename={history.rename}
          togglePin={history.togglePin}
          remove={history.remove}
          activeSessionId={chat.sessionId}
          onSelect={chat.loadSession}
          onNewChat={chat.resetSession}
        />
      )}
      <div className="content-scroll" style={{ height: "100%", display: "flex", flexDirection: "column", flex: 1 }}>
        {!user && (
          <p className="text-[12px] text-slate-400 text-center mb-2">
            Log in to save and revisit past conversations — guest chats stay only in this browser.
          </p>
        )}
        <ChatWindow chat={chat} />
      </div>
    </div>
  );
}