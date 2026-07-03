import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TerminalSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Button from "../components/ui/Button";
import TerminalWindow from "../components/ui/TerminalWindow";
import Field from "../components/ui/Field";

const ROLES = [
  ["frontend", "Frontend"], ["backend", "Backend"], ["fullstack", "Fullstack"],
  ["ui_ux", "UI / UX"], ["mobile", "Mobile"], ["devops", "DevOps"],
  ["data_ml", "Data / ML"], ["product", "Product"],
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "", username: "", password: "", full_name: "", primary_role: "frontend",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/onboarding");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 font-mono text-lg font-semibold text-ink">
          <TerminalSquare className="h-6 w-6 text-accept" />
          collab<span className="text-accept">space</span>
        </div>

        <TerminalWindow title="~/auth/register">
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <Field label="full name" value={form.full_name} onChange={set("full_name")} />
            <Field label="username" value={form.username} onChange={set("username")} />
            <Field label="email" type="email" value={form.email} onChange={set("email")} />
            <Field label="password (min 8 chars)" type="password" value={form.password} onChange={set("password")} />
            <Field label="primary role" as="select" value={form.primary_role} onChange={set("primary_role")}>
              {ROLES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Field>

            {error && <p className="font-mono text-xs text-reject">// error: {error}</p>}

            <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
              {submitting ? "creating account..." : "$ git init me"}
            </Button>
          </form>
        </TerminalWindow>

        <p className="mt-4 text-center font-mono text-xs text-muted">
          already have an account?{" "}
          <Link to="/login" className="text-link hover:underline">log in</Link>
        </p>
      </div>
    </div>
  );
}
