export default function MessageBubble({ message, isOwn }) {
  const time = new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[75%] rounded-lg px-3.5 py-2 text-sm leading-relaxed ${
          isOwn
            ? "bg-accept/15 text-ink border border-accept/25 rounded-br-sm"
            : "bg-elevated text-ink border border-border rounded-bl-sm"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        <span className="mt-1 block text-right font-mono text-[10px] text-muted">{time}</span>
      </div>
    </div>
  );
}
