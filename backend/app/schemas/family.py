from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class FamilyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organization_id: UUID
    name: str
    created_at: datetime


class FamilyMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    family_id: UUID
    user_id: UUID
    joined_at: datetime
