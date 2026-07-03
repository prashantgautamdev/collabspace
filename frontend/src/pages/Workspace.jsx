import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, MessageSquare, Check, Plus, ExternalLink } from "lucide-react";
import { fetchProject, updateProject, addMilestone, toggleMilestone } from "../api/projects";
import TerminalWindow from "../components/ui/TerminalWindow";
import Field from "../components/ui/Field";
import Button from "../components/ui/Button";

export default function Workspace() {
  const { connectionId } = useParams();
  const [project, setProject] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", description: "", repo_url: "" });
  const [milestoneDraft, setMilestoneDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () =>
    fetchProject(connectionId).then((p) => {
      setProject(p);
      setEditForm({ title: p.title, description: p.description || "", repo_url: p.repo_url || "" });
    });

  useEffect(() => {
    load().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectionId]);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProject(connectionId, editForm);
      setProject((prev) => ({ ...prev, ...updated }));
    } finally {
      setSaving(false);
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    const title = milestoneDraft.trim();
    if (!title) return;
    const milestone = await addMilestone(connectionId, { title });
    setProject((prev) => ({ ...prev, milestones: [...prev.milestones, milestone] }));
    setMilestoneDraft("");
  };

  const handleToggle = async (milestoneId) => {
    const updated = await toggleMilestone(connectionId, milestoneId);
    setProject((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) => (m.id === milestoneId ? updated : m)),
    }));
  };

  if (loading || !project) return <p className="font-mono text-sm text-muted">$ loading workspace...</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <Link to="/matches" className="flex items-center gap-1.5 font-mono text-xs text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> matches
        </Link>
        <Link to={`/chat/${connectionId}`} className="flex items-center gap-1.5 font-mono text-xs text-muted hover:text-accept">
          <MessageSquare className="h-3.5 w-3.5" /> open chat
        </Link>
      </div>

      <TerminalWindow title="~/workspace/README.md" className="mb-6">
        <form onSubmit={handleSaveDetails} className="space-y-3 p-5">
          <Field label="project title" value={editForm.title} onChange={(v) => setEditForm((f) => ({ ...f, title: v }))} />
          <Field
            label="description"
            as="textarea"
            value={editForm.description}
            onChange={(v) => setEditForm((f) => ({ ...f, description: v }))}
          />
          <Field
            label="repository url"
            value={editForm.repo_url}
            onChange={(v) => setEditForm((f) => ({ ...f, repo_url: v }))}
          />
          {editForm.repo_url && (
            <a
              href={editForm.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs text-link hover:underline"
            >
              <ExternalLink className="h-3 w-3" /> open repo
            </a>
          )}
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "saving..." : "$ save changes"}
          </Button>
        </form>
      </TerminalWindow>

      <TerminalWindow title="~/workspace/milestones.todo">
        <div className="p-5">
          <form onSubmit={handleAddMilestone} className="mb-4 flex gap-2">
            <input
              value={milestoneDraft}
              onChange={(e) => setMilestoneDraft(e.target.value)}
              placeholder="add a milestone..."
              className="flex-1 rounded-lg border border-border bg-base px-3 py-2 font-mono text-sm text-ink focus:outline-none focus:border-accept"
            />
            <Button type="submit" variant="ghost">
              <Plus className="h-4 w-4" />
            </Button>
          </form>

          {project.milestones.length === 0 ? (
            <p className="font-mono text-xs text-muted">// no milestones yet</p>
          ) : (
            <ul className="space-y-2">
              {project.milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggle(m.id)}
                    aria-label={m.is_completed ? "Mark incomplete" : "Mark complete"}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                      m.is_completed ? "border-accept bg-accept/20 text-accept" : "border-border text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <span className={`font-mono text-sm ${m.is_completed ? "text-muted line-through" : "text-ink"}`}>
                    {m.title}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </TerminalWindow>
    </div>
  );
}
