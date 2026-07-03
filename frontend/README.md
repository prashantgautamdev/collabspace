# CollabSpace — Frontend

React + Tailwind client for the CollabSpace backend (see `../backend`).

## Design direction
Since this is a developer/hackathon matchmaking tool, the whole UI leans on **git/terminal
vernacular** instead of a generic dark theme: profile cards render as `diff --profile`
windows with skills listed as `+ added` diff lines, "Connect" reads as a git-merge action,
"Skip" reads as `git reset --hard`, and chat rooms open as an `ssh` session. Palette:
navy-charcoal base (`#0B0E13`), diff-green for accept, coral for reject, amber for the
match moment. `JetBrains Mono` carries labels/data, `Inter` carries body text.

## Setup
```bash
cd frontend
npm install
cp .env.example .env   # point at your backend's URL if not localhost:8000
npm run dev
```
Runs at http://localhost:5173 and expects the FastAPI backend at http://localhost:8000
(update `backend/.env`'s `FRONTEND_ORIGIN` to match this origin for CORS).

## Structure
```
src/
  api/            # axios wrappers per backend resource (auth, users, projects)
  context/
    AuthContext.jsx    # JWT storage + current user
    SocketContext.jsx  # single persistent WebSocket, pub/sub for events
  components/
    ui/            # Button, Pill, Field, TerminalWindow (signature chrome)
    layout/        # Navbar, ProtectedRoute
    swipe/          # SwipeCard (drag physics), SwipeDeck, MatchModal
    chat/            # ChatWindow, MessageBubble
  pages/            # Login, Register, Onboarding, Dashboard, Matches, ChatPage, Workspace
  App.jsx            # routes
```

## How the realtime pieces fit together
- `SocketContext` opens one `ws://.../ws?token=<jwt>` connection for the whole session and
  re-dispatches incoming frames by `type` to whichever component subscribed.
- `Dashboard` subscribes to `new_match` — the alert can arrive while the user is mid-swipe,
  and pops `MatchModal` immediately.
- `ChatWindow` subscribes to `chat_message` and `typing`, scoped to its own `connection_id`,
  and calls `send()` on the same socket to post messages/typing pings.
- Chat history itself loads once via REST (`GET /project/messages`) on mount, then the
  socket takes over for anything sent after that.

## Build for production
```bash
npm run build   # outputs to dist/
npm run preview
```

## Pushing to GitHub
This folder is meant to live alongside `backend/` in the same repo (see the root README
for the full `git init` → `push` sequence). The root `.gitignore` already excludes
`node_modules/`, `dist/`, and `.env`.
