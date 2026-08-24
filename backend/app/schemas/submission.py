from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organization_id: UUID
    family_id: UUID
    challenge_id: UUID
    submitted_by: UUID
    status: str
    proof_path: str | None = None
    submitted_at: datetime
    reviewed_by: UUID | None = None
    reviewed_at: datetime | None = None
    review_note: str | None = None


class SubmissionCreateRequest(BaseModel):
    proof_path: str | None = None


class SubmissionStatusUpdateRequest(BaseModel):
    status: Literal["approved", "rejected"]