import { useEffect, useState, useCallback } from "react";
import { fetchSuggestions, swipeOnUser } from "../api/users";
import { useSocket } from "../context/SocketContext";
import SwipeDeck from "../components/swipe/SwipeDeck";
import MatchModal from "../components/swipe/MatchModal";

export default function Dashboard() {
  const { subscribe } = useSocket();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMatch, setActiveMatch] = useState(null);

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSuggestions(20);
      setProfiles(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  // Live "It's a match!" alert — fires the instant the other side also accepts.
  useEffect(() => {
    return subscribe("new_match", (data) => {
      setActiveMatch(data);
    });
  }, [subscribe]);

  const handleSwipe = async (profile, action) => {
    setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
    try {
      await swipeOnUser(profile.id, action);
    } catch {
      // swallow — the card is already gone from the deck; a failed log
      // shouldn't block the swiping experience
    }
  };

  return (
    <div>
      <div className="mb-8 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">// find your co-founder for the weekend</p>
        <h1 className="mt-1 font-mono text-2xl font-bold text-ink">the deck</h1>
      </div>

      <SwipeDeck profiles={profiles} onSwipe={handleSwipe} onReload={loadSuggestions} loading={loading} />

      <MatchModal match={activeMatch} onClose={() => setActiveMatch(null)} />
    </div>
  );
}
