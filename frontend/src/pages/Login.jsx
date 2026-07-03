import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TerminalSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Button from "../components/ui/Button";
import TerminalWindow from "../components/ui/TerminalWindow";
import Field from "../components/ui/Field";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 font-mono text-lg font-semibold text-ink">
          <TerminalSquare className="h-6 w-6 text-accept" />
          collab<span className="text-accept">space</span>
        </div>

        <TerminalWindow title="~/auth/login">
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <Field label="email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
            <Field label="password" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} />

            {error && <p className="font-mono text-xs text-reject">// error: {error}</p>}

            <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
              {submitting ? "authenticating..." : "$ login"}
            </Button>
          </form>
        </TerminalWindow>

        <p className="mt-4 text-center font-mono text-xs text-muted">
          no account?{" "}
          <Link to="/register" className="text-link hover:underline">
            git clone yourself in
          </Link>
        </p>
      </div>
    </div>
  );
}
