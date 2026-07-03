import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, FolderGit2 } from "lucide-react";
import { fetchMatches } from "../api/users";
import TerminalWindow from "../components/ui/TerminalWindow";
import Pill from "../components/ui/Pill";

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatches().then(setMatches).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">// merged branches</p>
        <h1 className="mt-1 font-mono text-2xl font-bold text-ink">your matches</h1>
      </div>

      {loading ? (
        <p className="font-mono text-sm text-muted">$ loading matches...</p>
      ) : matches.length === 0 ? (
        <p className="font-mono text-sm text-muted">// no matches yet. head back to the deck and start merging.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {matches.map((m) => (
            <TerminalWindow key={m.connection_id} title={`@${m.matched_user.username}`}>
              <div className="flex items-start gap-3 p-4">
                <img
                  src={m.matched_user.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${m.matched_user.username}`}
                  alt={m.matched_user.username}
                  className="h-12 w-12 rounded-lg border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-mono text-sm font-semibold text-ink">
                    {m.matched_user.full_name || m.matched_user.username}
                  </h3>
                  <Pill tone="role">{m.matched_user.primary_role}</Pill>
                  <div className="mt-3 flex gap-2">
                    <Link
                      to={`/chat/${m.connection_id}`}
                      className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 font-mono text-xs text-ink hover:border-accept hover:text-accept transition"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> chat
                    </Link>
                    <Link
                      to={`/workspace/${m.connection_id}`}
                      className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 font-mono text-xs text-ink hover:border-link hover:text-link transition"
                    >
                      <FolderGit2 className="h-3.5 w-3.5" /> workspace
                    </Link>
                  </div>
                </div>
              </div>
            </TerminalWindow>
          ))}
        </div>
      )}
    </div>
  );
}
