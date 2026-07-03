import { useEffect, useRef, useState, useCallback } from "react";
import { Send } from "lucide-react";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";
import { fetchChatHistory } from "../../api/projects";
import TerminalWindow from "../ui/TerminalWindow";
import MessageBubble from "./MessageBubble";

export default function ChatWindow({ connectionId, otherUser }) {
  const { user } = useAuth();
  const { subscribe, send, isConnected } = useSocket();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [otherIsTyping, setOtherIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Load history once via REST, then let the socket stream new messages in live.
  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchChatHistory(connectionId)
      .then((history) => active && setMessages(history))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [connectionId]);

  useEffect(() => {
    const unsubMessage = subscribe("chat_message", (data) => {
      if (data.connection_id !== connectionId) return;
      setMessages((prev) => [...prev, data.message]);
    });
    const unsubTyping = subscribe("typing", (data) => {
      if (data.connection_id !== connectionId) return;
      setOtherIsTyping(true);
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setOtherIsTyping(false), 2000);
    });
    return () => {
      unsubMessage();
      unsubTyping();
      clearTimeout(typingTimeoutRef.current);
    };
  }, [connectionId, subscribe]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, otherIsTyping]);

  const handleSend = useCallback(
    (e) => {
      e.preventDefault();
      const content = draft.trim();
      if (!content) return;
      const sent = send({ type: "chat_message", connection_id: connectionId, content });
      if (sent) setDraft("");
    },
    [draft, connectionId, send]
  );

  const handleChange = (e) => {
    setDraft(e.target.value);
    send({ type: "typing", connection_id: connectionId });
  };

  return (
    <TerminalWindow title={`ssh chat@${otherUser?.username || "room"} — ${isConnected ? "connected" : "reconnecting..."}`}>
      <div className="flex h-[520px] flex-col">
        <div className="flex-1 space-y-2.5 overflow-y-auto scrollbar-thin p-4">
          {loading ? (
            <p className="font-mono text-xs text-muted">$ loading history...</p>
          ) : messages.length === 0 ? (
            <p className="font-mono text-xs text-muted">
              // room created. say hi to @{otherUser?.username} to get started.
            </p>
          ) : (
            messages.map((m) => (
              <MessageBubble key={m.id} message={m} isOwn={m.sender_id === user.id} />
            ))
          )}
          {otherIsTyping && (
            <p className="font-mono text-xs text-muted animate-pulse">@{otherUser?.username} is typing...</p>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border p-3">
          <span className="font-mono text-sm text-accept">$</span>
          <input
            value={draft}
            onChange={handleChange}
            placeholder="type a message..."
            className="flex-1 bg-transparent font-mono text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message"
            className="rounded-lg bg-accept/15 p-2 text-accept hover:bg-accept/25 disabled:opacity-30 transition"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </TerminalWindow>
  );
}
