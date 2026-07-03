/**
 * The app's signature visual motif: every major surface (swipe card, chat
 * room, project workspace) is framed like an open terminal window, tying
 * back to the "developers finding developers" premise.
 */
export default function TerminalWindow({ title, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-border bg-surface shadow-card overflow-hidden ${className}`}>
      <div className="flex items-center gap-2 border-b border-border bg-elevated px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-reject/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-match/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-accept/70" />
        {title && (
          <span className="ml-2 truncate font-mono text-xs text-muted">{title}</span>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}
