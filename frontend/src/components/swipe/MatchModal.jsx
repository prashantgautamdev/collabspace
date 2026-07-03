import { AnimatePresence, motion } from "framer-motion";
import { GitMerge, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";

export default function MatchModal({ match, onClose }) {
  const navigate = useNavigate();
  if (!match) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-base/80 backdrop-blur-sm px-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="w-full max-w-sm rounded-xl border border-match/40 bg-surface p-6 text-center shadow-card"
          initial={{ scale: 0.85, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-match/15">
            <GitMerge className="h-6 w-6 text-match" />
          </div>
          <p className="font-mono text-xs uppercase tracking-widest text-match">merge successful</p>
          <h2 className="mt-1 font-mono text-xl font-bold text-ink">
            You and @{match.user.username} matched
          </h2>
          <p className="mt-2 text-sm text-muted">
            A shared workspace and chat room just unlocked — say hi and start scoping the build.
          </p>

          <div className="mt-6 flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={onClose}>
              keep swiping
            </Button>
            <Button
              variant="match"
              className="flex-1"
              onClick={() => {
                onClose();
                navigate(`/chat/${match.connection_id}`);
              }}
            >
              <MessageSquare className="h-4 w-4" /> chat now
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
