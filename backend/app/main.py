"""
CollabSpace API entrypoint.

Run locally:
    uvicorn app.main:app --reload --port 8000

Run with Docker/production:
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database import Base, engine
from app.routers import auth, users, websocket, projects

# In production, prefer Alembic migrations over create_all().
# create_all() is convenient for local dev / first run.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CollabSpace API",
    description="Tinder-style partner-finder platform for developers & hackathon participants.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(websocket.router)


@app.get("/api/health", tags=["health"])
def health_check():
    return {"status": "ok"}
