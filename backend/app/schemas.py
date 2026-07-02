"""
Pydantic schemas: request/response contracts. Kept separate from ORM models
so we never accidentally leak fields like hashed_password to the client.
"""
from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr, Field, ConfigDict

from app.models import DeveloperRole, ProficiencyLevel, ConnectionStatus


# ---------- Auth ----------

class UserRegister(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8, max_length=128)
    full_name: Optional[str] = None
    primary_role: DeveloperRole


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: str          # user id
    exp: int


# ---------- Skills ----------

class SkillOut(BaseModel):
    id: int
    name: str
    category: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class UserSkillIn(BaseModel):
    skill_name: str
    proficiency: ProficiencyLevel = ProficiencyLevel.INTERMEDIATE


class UserSkillOut(BaseModel):
    skill: SkillOut
    proficiency: ProficiencyLevel

    model_config = ConfigDict(from_attributes=True)


# ---------- Profile / Onboarding ----------

class ProfileOnboard(BaseModel):
    """Payload for completing onboarding after registration."""
    bio: Optional[str] = Field(None, max_length=1000)
    avatar_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    is_available_for_hackathon: bool = True
    skills: List[UserSkillIn] = []


class UserPublic(BaseModel):
    """What one user sees about ANOTHER user (card / match view)."""
    id: str
    username: str
    full_name: Optional[str]
    bio: Optional[str]
    avatar_url: Optional[str]
    primary_role: DeveloperRole
    is_available_for_hackathon: bool
    github_url: Optional[str]
    linkedin_url: Optional[str]
    skills: List[UserSkillOut] = []

    model_config = ConfigDict(from_attributes=True)


class UserMe(UserPublic):
    """What the logged-in user sees about themselves."""
    email: EmailStr
    created_at: datetime


# ---------- Connections / Swipes ----------

class SwipeAction(BaseModel):
    target_user_id: str
    action: ConnectionStatus = Field(..., description="Only ACCEPTED or REJECTED allowed here")


class ConnectionOut(BaseModel):
    id: str
    requester_id: str
    target_id: str
    status: ConnectionStatus
    is_mutual_match: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MatchOut(BaseModel):
    connection_id: str
    matched_user: UserPublic
    matched_at: datetime


# ---------- Messages ----------

class MessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


class MessageOut(BaseModel):
    id: str
    connection_id: str
    sender_id: str
    content: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- Project workspace ----------

class MilestoneIn(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    due_date: Optional[datetime] = None


class MilestoneOut(BaseModel):
    id: int
    title: str
    is_completed: bool
    due_date: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


class ProjectIn(BaseModel):
    title: str
    description: Optional[str] = None
    repo_url: Optional[str] = None


class ProjectOut(BaseModel):
    id: str
    connection_id: str
    title: str
    description: Optional[str]
    repo_url: Optional[str]
    milestones: List[MilestoneOut] = []

    model_config = ConfigDict(from_attributes=True)
