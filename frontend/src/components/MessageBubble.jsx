import { memo } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { Ticket, AlertTriangle } from "lucide-react";
import AgentRouteVisualizer from "./AgentRouteVisualizer";
import SourcesPanel from "./SourcesPanel";
import MessageActions from "./MessageActions";

const AGENT_LABELS = {
  billing_agent: "Billing",
  technical_agent: "Technical",
  product_agent: "Product",
  complaint_agent: "Complaint",
  faq_agent: "FAQ",
};

function formatTicketId(uid) {
  if (!uid) return null;
  return `CS-${uid.slice(0, 8).toUpperCase()}`;
}

function MessageBubble({ message, sessionId, isLast, onRegenerate }) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`msg-row ${isUser ? "user" : "assistant"}`}
      role="article"
      aria-label={isUser ? "Your message" : "Nova AI response"}
    >
      <div className="avatar" aria-hidden="true">{isUser ? "You" : "AI"}</div>
      <div className="min-w-0">
        <div className="bubble">
          {isUser ? (
            message.content
          ) : (
            <div className="prose-chat text-[14.5px] leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {!isUser && (message.agents?.length > 0 || message.ticketId) && (
          <div className="signal-rail" aria-label="Routing details">
            {message.agents?.map((a) => (
              <span className="signal-chip" key={a}>
                <span className="dot" aria-hidden="true" />
                {AGENT_LABELS[a] || a}
              </span>
            ))}
            {message.sentiment === "very_negative" && (
              <span className="signal-chip escalated">
                <AlertTriangle size={10} aria-hidden="true" />
                escalated
              </span>
            )}
            {message.ticketId && (
              <span className="signal-chip ticket">
                <Ticket size={10} aria-hidden="true" />
                {formatTicketId(message.ticketId)}
              </span>
            )}
          </div>
        )}

        {!isUser && <AgentRouteVisualizer intents={message.intents} agentsInvoked={message.agents} />}
        {!isUser && <SourcesPanel sources={message.sources} />}
        {!isUser && message.content && !message.content.startsWith("⚠️") && (
          <MessageActions
            content={message.content}
            sessionId={sessionId}
            isLast={isLast}
            onRegenerate={onRegenerate}
          />
        )}
      </div>
    </motion.div>
  );
}

// Performance: avoid re-rendering every prior message bubble whenever a new
// message is appended to the list — only re-render if this message's own
// props actually changed.
export default memo(MessageBubble);
