"""
Shared Project Workspace endpoints, scoped to a matched connection.
A Project row is auto-created when a match happens (see crud.record_swipe);
these endpoints let both partners edit it and manage milestones.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import crud, schemas, models
from app.database import get_db
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/connections/{connection_id}/project", tags=["projects"])


def _get_authorized_project(db: Session, connection_id: str, user: models.User) -> models.Project:
    connection = db.query(models.Connection).filter(models.Connection.id == connection_id).first()
    if not connection or not connection.is_mutual_match:
        raise HTTPException(status_code=404, detail="Match not found")
    if not crud.is_participant(connection, user.id):
        raise HTTPException(status_code=403, detail="Not a participant in this match")

    project = db.query(models.Project).filter(models.Project.connection_id == connection_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project workspace not found")
    return project


@router.get("", response_model=schemas.ProjectOut)
def get_project(
    connection_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return _get_authorized_project(db, connection_id, current_user)


@router.put("", response_model=schemas.ProjectOut)
def update_project(
    connection_id: str,
    payload: schemas.ProjectIn,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    project = _get_authorized_project(db, connection_id, current_user)
    project.title = payload.title
    project.description = payload.description
    project.repo_url = payload.repo_url
    db.commit()
    db.refresh(project)
    return project


@router.post("/milestones", response_model=schemas.MilestoneOut, status_code=201)
def add_milestone(
    connection_id: str,
    payload: schemas.MilestoneIn,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    project = _get_authorized_project(db, connection_id, current_user)
    milestone = models.Milestone(project_id=project.id, title=payload.title, due_date=payload.due_date)
    db.add(milestone)
    db.commit()
    db.refresh(milestone)
    return milestone


@router.patch("/milestones/{milestone_id}/toggle", response_model=schemas.MilestoneOut)
def toggle_milestone(
    connection_id: str,
    milestone_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    project = _get_authorized_project(db, connection_id, current_user)
    milestone = db.query(models.Milestone).filter(
        models.Milestone.id == milestone_id, models.Milestone.project_id == project.id
    ).first()
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    milestone.is_completed = not milestone.is_completed
    db.commit()
    db.refresh(milestone)
    return milestone


@router.get("/messages", response_model=List[schemas.MessageOut])
def get_chat_history(
    connection_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """REST fallback to load chat history on room open, before the WebSocket takes over live delivery."""
    connection = db.query(models.Connection).filter(models.Connection.id == connection_id).first()
    if not connection or not connection.is_mutual_match:
        raise HTTPException(status_code=404, detail="Match not found")
    if not crud.is_participant(connection, current_user.id):
        raise HTTPException(status_code=403, detail="Not a participant in this match")
    return crud.get_chat_history(db, connection_id)
