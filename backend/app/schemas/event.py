from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organization_id: UUID
    name: str
    description: str | None = None
    starts_at: datetime
    ends_at: datetime | None = None
    created_at: datetime


class EventCreateRequest(BaseModel):
    name: str
    description: str | None = None
    starts_at: datetime
    ends_at: datetime | None = None


class EventUpdateRequest(BaseModel):
    name: str | None = None
    description: str | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None