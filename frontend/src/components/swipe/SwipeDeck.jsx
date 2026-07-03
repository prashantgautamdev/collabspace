import { AnimatePresence } from "framer-motion";
import { X, GitMerge, RotateCcw } from "lucide-react";
import SwipeCard from "./SwipeCard";
import Button from "../ui/Button";

export default function SwipeDeck({ profiles, onSwipe, onReload, loading }) {
  const visible = profiles.slice(0, 3); // render top 3 for a light stacked-card effect

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[520px] w-full max-w-sm">
        {visible.length === 0 && !loading && (
          <div className="flex h-full flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border text-center">
            <p className="font-mono text-sm text-muted">
              $ no more candidates in range
              <br />
              // check back after your next commit
            </p>
            <Button variant="ghost" onClick={onReload}>
              <RotateCcw className="h-4 w-4" /> refetch
            </Button>
          </div>
        )}

        <AnimatePresence>
          {visible
            .slice()
            .reverse()
            .map((profile, idx) => (
              <SwipeCard
                key={profile.id}
                profile={profile}
                isTop={idx === visible.length - 1}
                onSwipe={(action) => onSwipe(profile, action)}
              />
            ))}
        </AnimatePresence>
      </div>

      {visible.length > 0 && (
        <div className="mt-8 flex items-center gap-5">
          <Button
            variant="danger"
            className="h-14 w-14 rounded-full p-0"
            onClick={() => onSwipe(visible[0], "rejected")}
            aria-label="Skip this profile"
          >
            <X className="h-6 w-6" />
          </Button>
          <Button
            variant="primary"
            className="h-14 w-14 rounded-full p-0"
            onClick={() => onSwipe(visible[0], "accepted")}
            aria-label="Connect with this profile"
          >
            <GitMerge className="h-6 w-6" />
          </Button>
        </div>
      )}
    </div>
  );
}
