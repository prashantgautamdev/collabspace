import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, X } from "lucide-react";
import { completeOnboarding } from "../api/users";
import { useAuth } from "../context/AuthContext";
import Button from "../components/ui/Button";
import TerminalWindow from "../components/ui/TerminalWindow";
import Field from "../components/ui/Field";
import Pill from "../components/ui/Pill";

const PROFICIENCIES = ["beginner", "intermediate", "advanced", "expert"];

export default function Onboarding() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    bio: "", avatar_url: "", github_url: "", linkedin_url: "", is_available_for_hackathon: true,
  });
  const [skills, setSkills] = useState([]);
  const [skillDraft, setSkillDraft] = useState("");
  const [proficiencyDraft, setProficiencyDraft] = useState("intermediate");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const addSkill = () => {
    const name = skillDraft.trim();
    if (!name || skills.some((s) => s.skill_name.toLowerCase() === name.toLowerCase())) return;
    setSkills((prev) => [...prev, { skill_name: name, proficiency: proficiencyDraft }]);
    setSkillDraft("");
  };

  const removeSkill = (name) => setSkills((prev) => prev.filter((s) => s.skill_name !== name));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await completeOnboarding({ ...form, skills });
      await refreshUser();
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Couldn't save your profile.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <TerminalWindow title="~/profile/onboarding.yaml">
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <Field label="bio" as="textarea" value={form.bio} onChange={set("bio")} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="github url" value={form.github_url} onChange={set("github_url")} />
              <Field label="linkedin url" value={form.linkedin_url} onChange={set("linkedin_url")} />
            </div>
            <Field label="avatar url (optional)" value={form.avatar_url} onChange={set("avatar_url")} />

            <label className="flex items-center gap-2 font-mono text-xs text-muted">
              <input
                type="checkbox"
                checked={form.is_available_for_hackathon}
                onChange={(e) => set("is_available_for_hackathon")(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-accept"
              />
              available for hackathons right now
            </label>

            <div>
              <span className="mb-1 block font-mono text-xs text-muted">skills</span>
              <div className="flex gap-2">
                <input
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                  placeholder="e.g. React"
                  className="flex-1 rounded-lg border border-border bg-base px-3 py-2 font-mono text-sm text-ink focus:outline-none focus:border-accept"
                />
                <select
                  value={proficiencyDraft}
                  onChange={(e) => setProficiencyDraft(e.target.value)}
                  className="rounded-lg border border-border bg-base px-2 font-mono text-xs text-ink focus:outline-none focus:border-accept"
                >
                  {PROFICIENCIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <Button type="button" variant="ghost" onClick={addSkill}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {skills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <Pill key={s.skill_name} tone="skill">
                      {s.skill_name} · {s.proficiency}
                      <button
                        type="button"
                        onClick={() => removeSkill(s.skill_name)}
                        className="ml-1.5 hover:text-reject"
                        aria-label={`Remove ${s.skill_name}`}
                      >
                        <X className="inline h-3 w-3" />
                      </button>
                    </Pill>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="font-mono text-xs text-reject">// error: {error}</p>}

            <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
              {submitting ? "saving..." : "$ git push profile"}
            </Button>
          </form>
        </TerminalWindow>
      </div>
    </div>
  );
}
