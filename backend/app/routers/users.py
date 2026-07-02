"""
User profile, matchmaking suggestions, and swipe endpoints.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import crud, schemas, models
from app.database import get_db
from app.core.deps import get_current_user
from app.routers.websocket import notify_new_match  # push a live alert on mutual match

router = APIRouter(prefix="/api/users", tags=["users"])


@router.post("/onboarding", response_model=schemas.UserMe)
def complete_onboarding(
    payload: schemas.ProfileOnboard,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Sets bio, links, availability, and skill list for a freshly registered user."""
    updated = crud.update_profile(db, current_user, payload)
    return updated


@router.get("/suggestions", response_model=List[schemas.UserPublic])
def suggested_partners(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Returns candidate profiles for the swipe dashboard, ranked by role
    complementarity (see crud.get_suggested_partners / COMPLEMENTARY_ROLE_MAP).
    """
    return crud.get_suggested_partners(db, current_user, limit=limit)


@router.post("/swipe", response_model=schemas.ConnectionOut)
async def swipe(
    payload: schemas.SwipeAction,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Logs a swipe (ACCEPTED = 'Connect', REJECTED = 'Skip').
    If this swipe completes a mutual ACCEPTED pair, both users are notified
    in real time over their open WebSocket connection (if any).
    """
    if payload.action not in (models.ConnectionStatus.ACCEPTED, models.ConnectionStatus.REJECTED):
        raise HTTPException(status_code=400, detail="action must be 'accepted' or 'rejected'")
    if payload.target_user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot swipe on yourself")
    if not crud.get_user_by_id(db, payload.target_user_id):
        raise HTTPException(status_code=404, detail="Target user not found")

    connection, is_new_match = crud.record_swipe(
        db, current_user, payload.target_user_id, payload.action
    )

    if is_new_match:
        target_user = crud.get_user_by_id(db, payload.target_user_id)
        await notify_new_match(connection, current_user, target_user)

    return connection


@router.get("/matches", response_model=List[schemas.MatchOut])
def list_matches(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Returns all mutual matches for the logged-in user, with the other user's public profile."""
    connections = crud.get_matches_for_user(db, current_user)
    results = []
    for c in connections:
        other_id = c.target_id if c.requester_id == current_user.id else c.requester_id
        other_user = crud.get_user_by_id(db, other_id)
        results.append(schemas.MatchOut(
            connection_id=c.id,
            matched_user=other_user,
            matched_at=c.updated_at,
        ))
    return results
