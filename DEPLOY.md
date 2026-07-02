# Deploying CollabSpace Backend (Render)

GitHub Pages **cannot** host this project — Pages only serves static HTML/CSS/JS,
but this is a live FastAPI server + Postgres database. That's why the
`deploy-pages` action was failing/cancelling. Use Render instead (free tier).

## Option A — One-click via `render.yaml` (Blueprint)

1. Push this repo to GitHub (see README for git commands).
2. Go to https://dashboard.render.com/blueprints
3. Click **New Blueprint Instance** → connect your GitHub repo.
4. Render reads `render.yaml` automatically and creates:
   - A **Web Service** (`collabspace-backend`) built from `backend/Dockerfile`
   - A free **PostgreSQL** database, already wired into `DATABASE_URL`
   - A random `SECRET_KEY` (auto-generated)
5. Click **Apply**. First build takes a few minutes.
6. Once live, your API is at:
   `https://collabspace-backend.onrender.com`
   Docs: `https://collabspace-backend.onrender.com/docs`

## Option B — Manual setup (no render.yaml)

1. Dashboard → **New +** → **PostgreSQL** → create `collabspace-db` (free plan).
   Copy the **Internal Database URL** it gives you.
2. Dashboard → **New +** → **Web Service** → connect repo.
   - Runtime: **Docker**
   - Root directory: `backend`
   - Render auto-detects `backend/Dockerfile`
3. Add Environment Variables:
   | Key | Value |
   |---|---|
   | `DATABASE_URL` | (the Internal Database URL from step 1) |
   | `SECRET_KEY` | any long random string |
   | `FRONTEND_ORIGIN` | your frontend's URL (e.g. `http://localhost:5173` for now) |
4. Deploy. Render builds the Docker image and starts:
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

## After deploy

- Test in browser: `<your-render-url>/docs` should show the Swagger UI.
- Update `FRONTEND_ORIGIN` env var once your React frontend has its own URL,
  so CORS allows it.
- For schema changes going forward, switch from `Base.metadata.create_all()`
  to Alembic migrations (already outlined in the main README).

## Alternatives to Render

- **Railway.app** — same Dockerfile works, add a Postgres plugin, set the same env vars.
- **Fly.io** — `fly launch` in the `backend/` folder detects the Dockerfile automatically.
- **PythonAnywhere** — good for very small/free deployments, no Docker needed (WSGI-based, would need minor tweaks for ASGI).

Keep GitHub Pages reserved for the **React frontend** (Step 3) once it's built —
that part genuinely is static and Pages will work fine for it.
