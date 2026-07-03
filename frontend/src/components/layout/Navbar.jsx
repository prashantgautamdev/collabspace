import { NavLink, useNavigate } from "react-router-dom";
import { LayoutGrid, MessagesSquare, LogOut, TerminalSquare } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const linkClasses = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-mono transition ${
    isActive ? "bg-elevated text-accept" : "text-muted hover:text-ink hover:bg-elevated"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-base/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-sm font-semibold text-ink">
          <TerminalSquare className="h-5 w-5 text-accept" />
          collab<span className="text-accept">space</span>
        </div>

        <nav className="flex items-center gap-1">
          <NavLink to="/dashboard" className={linkClasses}>
            <LayoutGrid className="h-4 w-4" /> deck
          </NavLink>
          <NavLink to="/matches" className={linkClasses}>
            <MessagesSquare className="h-4 w-4" /> matches
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-xs text-muted sm:inline">@{user?.username}</span>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-mono text-xs text-muted hover:text-reject hover:border-reject/40 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> exit
          </button>
        </div>
      </div>
    </header>
  );
}
