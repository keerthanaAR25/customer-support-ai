import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Pin, PinOff, Pencil, Trash2, Check, X, Plus } from "lucide-react";

/**
 * Presentational — all state (list, search, loading) lives in the parent
 * (ChatPage) via useConversationHistory, so the list can be refreshed
 * automatically whenever a new conversation is created from the chat itself,
 * not just on this component's own mount.
 */
export default function ConversationSidebar({
  conversations, loading, search, setSearch, rename, togglePin, remove,
  activeSessionId, onSelect, onNewChat,
}) {
  const [editingUid, setEditingUid] = useState(null);
  const [editValue, setEditValue] = useState("");

  const startEdit = (c) => {
    setEditingUid(c.session_uid);
    setEditValue(c.title);
  };

  const commitEdit = async (uid) => {
    if (editValue.trim()) await rename(uid, editValue.trim());
    setEditingUid(null);
  };

  const handleDelete = async (uid) => {
    if (uid === activeSessionId) onNewChat();
    await remove(uid);
  };

  return (
    <div className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col h-full">
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-signal-blue hover:bg-signal-blue text-white text-[13px] font-medium transition-colors"
        >
          <Plus size={14} /> New chat
        </button>
        <div className="relative mt-2">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-7 pr-2 py-1.5 text-[12.5px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            aria-label="Search conversations"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2" role="listbox" aria-label="Conversation history">
        {loading && <p className="text-[12px] text-slate-400 px-2 py-2">Loading…</p>}
        {!loading && conversations.length === 0 && (
          <p className="text-[12px] text-slate-400 px-2 py-2">
            {search ? "No conversations match your search." : "No past conversations yet."}
          </p>
        )}
        <AnimatePresence initial={false}>
          {conversations.map((c) => (
            <motion.div
              key={c.session_uid}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, height: 0 }}
              role="option"
              aria-selected={c.session_uid === activeSessionId}
              className={`group rounded-lg px-2.5 py-2 mb-1 cursor-pointer text-[13px] ${
                c.session_uid === activeSessionId
                  ? "bg-signal-blue-soft dark:bg-signal-blue-soft text-signal-blue dark:text-signal-blue"
                  : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
              onClick={() => editingUid !== c.session_uid && onSelect(c.session_uid)}
            >
              {editingUid === c.session_uid ? (
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <input
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitEdit(c.session_uid);
                      if (e.key === "Escape") setEditingUid(null);
                    }}
                    className="flex-1 text-[12.5px] px-1.5 py-1 rounded border border-signal-blue"
                  />
                  <button onClick={() => commitEdit(c.session_uid)} aria-label="Save name"><Check size={13} /></button>
                  <button onClick={() => setEditingUid(null)} aria-label="Cancel rename"><X size={13} /></button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5">
                    {c.pinned && <Pin size={11} className="shrink-0 text-signal-amber" />}
                    <span className="truncate font-medium flex-1">{c.title}</span>
                  </div>
                  <p className="truncate text-[11px] text-slate-400 mt-0.5">{c.last_message_preview}</p>

                  <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => { e.stopPropagation(); togglePin(c.session_uid, !c.pinned); }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                      title={c.pinned ? "Unpin" : "Pin"}
                      aria-label={c.pinned ? "Unpin conversation" : "Pin conversation"}
                    >
                      {c.pinned ? <PinOff size={11} /> : <Pin size={11} />}
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); startEdit(c); }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                      title="Rename"
                      aria-label="Rename conversation"
                    >
                      <Pencil size={11} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(c.session_uid); }}
                      className="p-1 rounded hover:bg-signal-red-soft dark:hover:bg-signal-red-soft text-signal-red"
                      title="Delete"
                      aria-label="Delete conversation"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}