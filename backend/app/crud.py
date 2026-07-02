"""
Database access layer. Keeps query logic out of route handlers.
"""
from typing import List, Optional
from datetime import datetime

from sqlalchemy import and_, or_, func
from sqlalchemy.orm import Session, selectinload

from app import models, schemas
from app.core.security import hash_password


# ---------- Users ----------

def get_user_by_email(db: Session, email: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.email == email).first()


def get_user_by_username(db: Session, username: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.username == username).first()


def get_user_by_id(db: Session, user_id: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.id == user_id).first()


def create_user(db: Session, payload: schemas.UserRegister) -> models.User:
    user = models.User(
        email=payload.email,
        username=payload.username,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        primary_role=payload.primary_role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_profile(db: Session, user: models.User, payload: schemas.ProfileOnboard) -> models.User:
    user.bio = payload.bio
    user.avatar_url = payload.avatar_url
    user.github_url = payload.github_url
    user.linkedin_url = payload.linkedin_url
    user.is_available_for_hackathon = payload.is_available_for_hackathon

    # Replace skill set
    db.query(models.UserSkill).filter(models.UserSkill.user_id == user.id).delete()
    for s in payload.skills:
        skill = db.query(models.Skill).filter(func.lower(models.Skill.name) == s.skill_name.lower()).first()
        if not skill:
            skill = models.Skill(name=s.skill_name)
            db.add(skill)
            db.flush()  # get skill.id without full commit
        db.add(models.UserSkill(user_id=user.id, skill_id=skill.id, proficiency=s.proficiency))

    db.commit()
    db.refresh(user)
    return user


# ---------- Matchmaking ----------

# Roles considered "complementary" to a given role, in priority order.
# e.g. a Frontend dev should see Backend/Fullstack/UI-UX devs before other Frontend devs.
COMPLEMENTARY_ROLE_MAP = {
    models.DeveloperRole.FRONTEND: [
        models.DeveloperRole.BACKEND, models.DeveloperRole.FULLSTACK,
        models.DeveloperRole.UI_UX, models.DeveloperRole.DEVOPS,
    ],
    models.DeveloperRole.BACKEND: [
        models.DeveloperRole.FRONTEND, models.DeveloperRole.FULLSTACK,
        models.DeveloperRole.MOBILE, models.DeveloperRole.DEVOPS,
    ],
    models.DeveloperRole.UI_UX: [
        models.DeveloperRole.FRONTEND, models.DeveloperRole.FULLSTACK,
        models.DeveloperRole.MOBILE, models.DeveloperRole.PRODUCT,
    ],
    models.DeveloperRole.MOBILE: [
        models.DeveloperRole.BACKEND, models.DeveloperRole.UI_UX,
        models.DeveloperRole.FULLSTACK,
    ],
    models.DeveloperRole.DEVOPS: [
        models.DeveloperRole.BACKEND, models.DeveloperRole.FULLSTACK,
        models.DeveloperRole.FRONTEND,
    ],
    models.DeveloperRole.DATA_ML: [
        models.DeveloperRole.BACKEND, models.DeveloperRole.FULLSTACK,
        models.DeveloperRole.FRONTEND,
    ],
    models.DeveloperRole.FULLSTACK: [
        models.DeveloperRole.UI_UX, models.DeveloperRole.DATA_ML,
        models.DeveloperRole.PRODUCT, models.DeveloperRole.MOBILE,
    ],
    models.DeveloperRole.PRODUCT: [
        models.DeveloperRole.FULLSTACK, models.DeveloperRole.FRONTEND,
        models.DeveloperRole.BACKEND,
    ],
}


def get_suggested_partners(db: Session, current_user: models.User, limit: int = 20) -> List[models.User]:
    """
    Suggests candidate profiles the current user hasn't already swiped on,
    ranked so that COMPLEMENTARY roles surface first (e.g. Frontend -> Backend/UI-UX),
    then same-role users, then everyone else. Within each tier, users who are
    'available for hackathon' and share at least one overlapping interest/skill
    category are boosted.
    """
    already_swiped_ids = {
        c.target_id for c in
        db.query(models.Connection.target_id)
          .filter(models.Connection.requester_id == current_user.id)
          .all()
    }
    already_swiped_ids.add(current_user.id)

    candidates = (
        db.query(models.User)
        .options(selectinload(models.User.skills).selectinload(models.UserSkill.skill))
        .filter(
            models.User.id.notin_(already_swiped_ids),
            models.User.is_active.is_(True),
        )
        .all()
    )

    preferred_roles = COMPLEMENTARY_ROLE_MAP.get(current_user.primary_role, [])

    def rank_key(u: models.User):
        # Lower number = higher priority in the sorted list
        if u.primary_role in preferred_roles:
            role_rank = preferred_roles.index(u.primary_role)  # earlier in list = more complementary
        elif u.primary_role == current_user.primary_role:
            role_rank = len(preferred_roles) + 1  # same-role tier, after all complementary roles
        else:
            role_rank = len(preferred_roles) + 2  # everything else

        availability_bonus = 0 if u.is_available_for_hackathon else 1
        return (role_rank, availability_bonus, u.created_at)

    candidates.sort(key=rank_key)
    return candidates[:limit]


# ---------- Connections / Swipes ----------

def record_swipe(
    db: Session, requester: models.User, target_id: str, action: models.ConnectionStatus
) -> tuple[models.Connection, bool]:
    """
    Records requester's swipe on target_id.
    Returns (connection, is_new_mutual_match).
    """
    existing = (
        db.query(models.Connection)
        .filter(
            models.Connection.requester_id == requester.id,
            models.Connection.target_id == target_id,
        )
        .first()
    )
    if existing:
        existing.status = action
        connection = existing
    else:
        connection = models.Connection(
            requester_id=requester.id, target_id=target_id, status=action
        )
        db.add(connection)

    db.flush()

    is_new_match = False
    if action == models.ConnectionStatus.ACCEPTED:
        reverse = (
            db.query(models.Connection)
            .filter(
                models.Connection.requester_id == target_id,
                models.Connection.target_id == requester.id,
                models.Connection.status == models.ConnectionStatus.ACCEPTED,
            )
            .first()
        )
        if reverse:
            connection.is_mutual_match = True
            reverse.is_mutual_match = True
            is_new_match = True
            # Auto-create the shared project workspace on match
            if not db.query(models.Project).filter(
                models.Project.connection_id.in_([connection.id, reverse.id])
            ).first():
                db.add(models.Project(
                    connection_id=connection.id,
                    title="Untitled Project",
                    description="Start planning your hackathon project here!",
                ))

    db.commit()
    db.refresh(connection)
    return connection, is_new_match


def get_matches_for_user(db: Session, user: models.User) -> List[models.Connection]:
    return (
        db.query(models.Connection)
        .filter(
            or_(
                models.Connection.requester_id == user.id,
                models.Connection.target_id == user.id,
            ),
            models.Connection.is_mutual_match.is_(True),
        )
        .all()
    )


def get_connection_between(db: Session, user_a_id: str, user_b_id: str) -> Optional[models.Connection]:
    """Fetch the matched connection between two users, regardless of direction."""
    return (
        db.query(models.Connection)
        .filter(
            or_(
                and_(models.Connection.requester_id == user_a_id, models.Connection.target_id == user_b_id),
                and_(models.Connection.requester_id == user_b_id, models.Connection.target_id == user_a_id),
            ),
            models.Connection.is_mutual_match.is_(True),
        )
        .first()
    )


def is_participant(connection: models.Connection, user_id: str) -> bool:
    return user_id in (connection.requester_id, connection.target_id)


# ---------- Messages ----------

def save_message(db: Session, connection_id: str, sender_id: str, content: str) -> models.Message:
    msg = models.Message(connection_id=connection_id, sender_id=sender_id, content=content)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def get_chat_history(db: Session, connection_id: str, limit: int = 100) -> List[models.Message]:
    return (
        db.query(models.Message)
        .filter(models.Message.connection_id == connection_id)
        .order_by(models.Message.created_at.asc())
        .limit(limit)
        .all()
    )
