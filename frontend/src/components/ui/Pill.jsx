export default function Pill({ children, tone = "default" }) {
  const tones = {
    default: "bg-elevated text-muted border-border",
    role: "bg-accept/10 text-accept border-accept/30",
    skill: "bg-link/10 text-link border-link/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-mono ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
