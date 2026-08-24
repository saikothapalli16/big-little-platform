from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ChallengeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organization_id: UUID
    title: str
    description: str | None = None
    points: int
    active: bool
    created_at: datetime


class ChallengeCreateRequest(BaseModel):
    title: str
    description: str | None = None
    points: int


class ChallengeUpdateRequest(BaseModel):
    title: str | None = None
    description: str | None = None
    points: int | None = None
    active: bool | None = None
