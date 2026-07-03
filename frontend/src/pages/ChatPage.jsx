import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FolderGit2 } from "lucide-react";
import { fetchMatches } from "../api/users";
import ChatWindow from "../components/chat/ChatWindow";

export default function ChatPage() {
  const { connectionId } = useParams();
  const [otherUser, setOtherUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatches()
      .then((matches) => {
        const match = matches.find((m) => m.connection_id === connectionId);
        setOtherUser(match?.matched_user || null);
      })
      .finally(() => setLoading(false));
  }, [connectionId]);

  if (loading) return <p className="font-mono text-sm text-muted">$ loading room...</p>;

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center justify-between">
        <Link to="/matches" className="flex items-center gap-1.5 font-mono text-xs text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> matches
        </Link>
        <Link
          to={`/workspace/${connectionId}`}
          className="flex items-center gap-1.5 font-mono text-xs text-muted hover:text-link"
        >
          <FolderGit2 className="h-3.5 w-3.5" /> open workspace
        </Link>
      </div>
      <ChatWindow connectionId={connectionId} otherUser={otherUser} />
    </div>
  );
}
