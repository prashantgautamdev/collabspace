export default function Field({ label, type = "text", value, onChange, as = "input", children }) {
  const baseClasses =
    "w-full rounded-lg border border-border bg-base px-3 py-2 font-mono text-sm text-ink focus:outline-none focus:border-accept";

  return (
    <label className="block">
      <span className="mb-1 block font-mono text-xs text-muted">{label}</span>
      {as === "select" ? (
        <select value={value} onChange={(e) => onChange(e.target.value)} className={baseClasses}>
          {children}
        </select>
      ) : as === "textarea" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className={`${baseClasses} resize-none`}
        />
      ) : (
        <input
          type={type}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={baseClasses}
        />
      )}
    </label>
  );
}
