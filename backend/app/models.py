"""
Normalized relational schema for CollabSpace.

Tables:
    users            -> core profile + auth data
    skills           -> master lookup table of skill names (React, Python, Figma, ...)
    user_skills      -> many-to-many association (user <-> skill) with proficiency
    connections      -> directed "swipe" record; a mutual pair of ACCEPTED rows = a match
    messages         -> chat messages, scoped to a connection (chat room = connection_id)
    projects         -> shared project workspace tied to a matched connection
    milestones       -> checklist items belonging to a project

Design notes:
- Connections are stored as a DIRECTED edge (requester -> target) so we can represent
  "Pending" (target hasn't responded), "Accepted" and "Rejected" per swiper.
  A mutual match is derived when both directions exist and are ACCEPTED
  (see crud.check_mutual_match). This mirrors how Tinder/Bumble model swipes.
- Enums are stored as native Postgres ENUM types for data integrity at the DB level.
"""
import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Column, String, Boolean, DateTime, ForeignKey, Enum as SAEnum,
    Integer, Text, UniqueConstraint, Table
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def gen_uuid():
    return str(uuid.uuid4())


class DeveloperRole(str, enum.Enum):
    FRONTEND = "frontend"
    BACKEND = "backend"
    FULLSTACK = "fullstack"
    UI_UX = "ui_ux"
    MOBILE = "mobile"
    DEVOPS = "devops"
    DATA_ML = "data_ml"
    PRODUCT = "product"


class ProficiencyLevel(str, enum.Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    EXPERT = "expert"


class ConnectionStatus(str, enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)

    full_name = Column(String(120), nullable=True)
    bio = Column(Text, nullable=True)
    avatar_url = Column(String(500), nullable=True)

    primary_role = Column(SAEnum(DeveloperRole, name="developer_role"), nullable=False)
    is_available_for_hackathon = Column(Boolean, default=True)
    github_url = Column(String(300), nullable=True)
    linkedin_url = Column(String(300), nullable=True)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    skills = relationship("UserSkill", back_populates="user", cascade="all, delete-orphan")
    sent_connections = relationship(
        "Connection", foreign_keys="Connection.requester_id", back_populates="requester"
    )
    received_connections = relationship(
        "Connection", foreign_keys="Connection.target_id", back_populates="target"
    )
    messages = relationship("Message", back_populates="sender")


class Skill(Base):
    """Master lookup table so skill names stay normalized (no free-text duplication)."""
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(80), unique=True, nullable=False, index=True)  # e.g. "React", "Python"
    category = Column(String(50), nullable=True)  # e.g. "frontend", "backend", "design"

    users = relationship("UserSkill", back_populates="skill")


class UserSkill(Base):
    """Association table: which skills a user has, and how proficient they are."""
    __tablename__ = "user_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill_id", name="uq_user_skill"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False)
    proficiency = Column(
        SAEnum(ProficiencyLevel, name="proficiency_level"),
        default=ProficiencyLevel.INTERMEDIATE,
    )

    user = relationship("User", back_populates="skills")
    skill = relationship("Skill", back_populates="users")


class Connection(Base):
    """
    Directed swipe record.
    requester swiped on target with `status`.
    A MATCH exists when both (A->B) and (B->A) rows are ACCEPTED.
    """
    __tablename__ = "connections"
    __table_args__ = (UniqueConstraint("requester_id", "target_id", name="uq_requester_target"),)

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    requester_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(SAEnum(ConnectionStatus, name="connection_status"), default=ConnectionStatus.PENDING)
    is_mutual_match = Column(Boolean, default=False)  # denormalized flag, set true on both sides once matched
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    requester = relationship("User", foreign_keys=[requester_id], back_populates="sent_connections")
    target = relationship("User", foreign_keys=[target_id], back_populates="received_connections")
    messages = relationship("Message", back_populates="connection", cascade="all, delete-orphan")
    project = relationship("Project", back_populates="connection", uselist=False, cascade="all, delete-orphan")


class Message(Base):
    """Chat message. A chat room == a matched connection_id."""
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    connection_id = Column(UUID(as_uuid=False), ForeignKey("connections.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    connection = relationship("Connection", back_populates="messages")
    sender = relationship("User", back_populates="messages")


class Project(Base):
    """Shared project workspace, created once a match happens."""
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    connection_id = Column(UUID(as_uuid=False), ForeignKey("connections.id", ondelete="CASCADE"), unique=True, nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    repo_url = Column(String(300), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    connection = relationship("Connection", back_populates="project")
    milestones = relationship("Milestone", back_populates="project", cascade="all, delete-orphan")


class Milestone(Base):
    __tablename__ = "milestones"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(UUID(as_uuid=False), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(150), nullable=False)
    is_completed = Column(Boolean, default=False)
    due_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="milestones")
