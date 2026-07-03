# CollabSpace

Tinder/Bumble-style partner-finder platform for developers & hackathon participants.

Full stack is now complete: **Step 1** (DB schema), **Step 2** (FastAPI backend), and
**Step 3** (React + Tailwind frontend, in `frontend/` — see `frontend/README.md` for its
own setup and design notes).

## Stack
- **Backend:** FastAPI + SQLAlchemy 2.0 + PostgreSQL + JWT (python-jose) + native WebSockets
- **Frontend:** React (Vite) + Tailwind CSS + Framer Motion for the swipe deck
- **Realtime:** raw `/ws` WebSocket endpoint (chat + match alerts), shared by both sides

## Running the whole thing locally
```bash
# terminal 1 — backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set DATABASE_URL / SECRET_KEY
uvicorn app.main:app --reload --port 8000

# terminal 2 — frontend
cd frontend && npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173 — register, complete onboarding, then open a second browser
(or incognito window) with a second account to swipe-match yourself and test live chat.

## Project layout
```
backend/
  app/
    core/
      config.py     # env-based settings
      security.py   # password hashing + JWT
      deps.py        # get_current_user (HTTP) / get_current_user_ws (WebSocket)
    routers/
      auth.py        # /api/auth/register, /login, /me
      users.py       # /api/users/onboarding, /suggestions, /swipe, /matches
      projects.py     # /api/connections/{id}/project, /milestones, /messages
      websocket.py     # /ws  (chat + live match notifications)
    models.py        # SQLAlchemy models (Users, Skills, Connections, Messages, Projects)
    schemas.py        # Pydantic request/response contracts
    crud.py            # DB queries + matchmaking algorithm
    database.py         # engine/session
    main.py               # app factory, CORS, router registration
  requirements.txt
  .env.example
```

## Local setup
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# create a Postgres DB and user matching .env, then:
cp .env.example .env   # edit DATABASE_URL / SECRET_KEY

uvicorn app.main:app --reload --port 8000
```
Docs: http://localhost:8000/docs

For real production use, swap `Base.metadata.create_all()` in `main.py` for Alembic migrations:
```bash
pip install alembic
alembic init alembic
# configure alembic.ini + env.py to point at app.database.Base / settings.DATABASE_URL
alembic revision --autogenerate -m "init"
alembic upgrade head
```

## Pushing this to GitHub
```bash
cd collabspace          # the folder containing this README
git init
git add .
git commit -m "CollabSpace: backend (schema, auth, matchmaking, chat websocket)"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
A root `.gitignore` is already included so `.env`, `__pycache__/`, and `node_modules/` won't be committed.
**Never commit your real `.env`** — only `.env.example` should be tracked.

## API quick reference
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account, returns JWT |
| POST | `/api/auth/login` | – | Login (OAuth2 form), returns JWT |
| GET | `/api/auth/me` | ✅ | Current user profile |
| POST | `/api/users/onboarding` | ✅ | Set bio/links/skills |
| GET | `/api/users/suggestions` | ✅ | Ranked candidate cards for swipe deck |
| POST | `/api/users/swipe` | ✅ | Log Connect/Skip; triggers match if mutual |
| GET | `/api/users/matches` | ✅ | List mutual matches |
| GET/PUT | `/api/connections/{id}/project` | ✅ | Shared project workspace |
| POST | `/api/connections/{id}/project/milestones` | ✅ | Add milestone |
| PATCH | `/api/connections/{id}/project/milestones/{id}/toggle` | ✅ | Toggle done |
| GET | `/api/connections/{id}/project/messages` | ✅ | Chat history (REST fallback) |
| WS | `/ws?token=<jwt>` | ✅ | Live chat + match alerts |

## WebSocket protocol
Connect: `ws://localhost:8000/ws?token=<JWT>`

Client → Server:
```json
{"type": "chat_message", "connection_id": "<uuid>", "content": "hey, want to team up?"}
{"type": "typing", "connection_id": "<uuid>"}
```
Server → Client:
```json
{"type": "new_match", "connection_id": "<uuid>", "user": {...}}
{"type": "chat_message", "connection_id": "<uuid>", "message": {...}}
{"type": "typing", "connection_id": "<uuid>", "user_id": "<uuid>"}
```

## What's not included (intentionally, for a first pass)
- Alembic migrations aren't wired up yet (`create_all()` is used for local dev — see backend README for how to add them)
- No refresh-token rotation; access tokens just expire and send the user back to `/login`
- No image upload for avatars (avatar_url is a plain string field / defaults to a generated identicon)
- No test suite yet — happy to add pytest + React Testing Library coverage next if useful
