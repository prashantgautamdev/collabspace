import { motion, useMotionValue, useTransform } from "framer-motion";
import { Github, Linkedin, GitBranch, Zap } from "lucide-react";
import TerminalWindow from "../ui/TerminalWindow";
import Pill from "../ui/Pill";

const ROLE_LABELS = {
  frontend: "frontend", backend: "backend", fullstack: "fullstack",
  ui_ux: "ui/ux", mobile: "mobile", devops: "devops", data_ml: "data/ml", product: "product",
};

export default function SwipeCard({ profile, onSwipe, isTop }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-12, 12]);
  const acceptOpacity = useTransform(x, [20, 120], [0, 1]);
  const rejectOpacity = useTransform(x, [-120, -20], [1, 0]);

  const handleDragEnd = (_, info) => {
    if (info.offset.x > 120) onSwipe("accepted");
    else if (info.offset.x < -120) onSwipe("rejected");
  };

  return (
    <motion.div
      className="absolute inset-0"
      style={isTop ? { x, rotate } : {}}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.96, opacity: 0, y: 12 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
    >
      <TerminalWindow title={`diff --profile ${profile.username}`} className="h-full cursor-grab active:cursor-grabbing select-none">
        {isTop && (
          <>
            <motion.span
              style={{ opacity: acceptOpacity }}
              className="pointer-events-none absolute right-6 top-16 z-10 -rotate-12 rounded border-2 border-accept px-3 py-1 font-mono text-lg font-bold text-accept"
            >
              MERGE
            </motion.span>
            <motion.span
              style={{ opacity: rejectOpacity }}
              className="pointer-events-none absolute left-6 top-16 z-10 rotate-12 rounded border-2 border-reject px-3 py-1 font-mono text-lg font-bold text-reject"
            >
              SKIP
            </motion.span>
          </>
        )}

        <div className="flex h-full flex-col p-5">
          <div className="flex items-start gap-4">
            <img
              src={profile.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${profile.username}`}
              alt={profile.username}
              className="h-16 w-16 rounded-lg border border-border bg-elevated object-cover"
              draggable={false}
            />
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-mono text-lg font-semibold text-ink">{profile.full_name || profile.username}</h3>
              <p className="truncate font-mono text-xs text-muted">@{profile.username}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Pill tone="role">
                  <GitBranch className="mr-1 inline h-3 w-3" />
                  {ROLE_LABELS[profile.primary_role] || profile.primary_role}
                </Pill>
                {profile.is_available_for_hackathon && (
                  <Pill tone="skill">
                    <Zap className="mr-1 inline h-3 w-3" />
                    available
                  </Pill>
                )}
              </div>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-ink/80">{profile.bio}</p>
          )}

          <div className="mt-4 flex-1 overflow-y-auto scrollbar-thin rounded-lg border border-border bg-base/60 p-3">
            <p className="mb-1.5 font-mono text-[11px] text-muted">{"// skills.diff"}</p>
            {profile.skills?.length ? (
              <ul className="space-y-1">
                {profile.skills.map((s) => (
                  <li key={s.skill.id} className="font-mono text-xs text-accept">
                    + {s.skill.name}
                    <span className="ml-2 text-muted">// {s.proficiency}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-mono text-xs text-muted">// no skills listed yet</p>
            )}
          </div>

          <div className="mt-4 flex gap-3 font-mono text-xs text-muted">
            {profile.github_url && (
              <a href={profile.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-ink">
                <Github className="h-3.5 w-3.5" /> github
              </a>
            )}
            {profile.linkedin_url && (
              <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-ink">
                <Linkedin className="h-3.5 w-3.5" /> linkedin
              </a>
            )}
          </div>
        </div>
      </TerminalWindow>
    </motion.div>
  );
}
