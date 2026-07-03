const VARIANTS = {
  primary: "bg-accept text-base hover:brightness-110 focus-visible:outline-accept",
  danger: "bg-reject text-base hover:brightness-110 focus-visible:outline-reject",
  ghost: "bg-transparent text-ink border border-border hover:bg-elevated",
  match: "bg-match text-base hover:brightness-110 focus-visible:outline-match",
};

export default function Button({ variant = "ghost", className = "", children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5
        font-mono text-sm font-semibold tracking-tight transition
        disabled:opacity-40 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
