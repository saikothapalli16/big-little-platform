from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.schemas.submission import (
    SubmissionCreateRequest,
    SubmissionResponse,
    SubmissionStatusUpdateRequest,
)
from backend.app.services.submission_service import (
    get_family_submissions,
    get_pending_submissions_for_organization,
    submit_challenge,
    update_submission_status,
)


router = APIRouter(
    prefix="/organizations",
    tags=["submissions"],
)


@router.post(
    "/{organization_id}/families/{family_id}/challenges/{challenge_id}/submissions",
    response_model=SubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_challenge_submission(
    organization_id: UUID,
    family_id: UUID,
    challenge_id: UUID,
    request: SubmissionCreateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return submit_challenge(
        db=db,
        organization_id=organization_id,
        family_id=family_id,
        challenge_id=challenge_id,
        user_id=UUID(str(current_user.id)),
        proof_path=request.proof_path,
    )


@router.get(
    "/{organization_id}/families/{family_id}/submissions",
    response_model=list[SubmissionResponse],
)
def get_family_submission_list(
    organization_id: UUID,
    family_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_family_submissions(
        db=db,
        organization_id=organization_id,
        family_id=family_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/submissions/pending",
    response_model=list[SubmissionResponse],
)
def get_pending_submission_list(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_pending_submissions_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.patch(
    "/{organization_id}/submissions/{submission_id}/status",
    response_model=SubmissionResponse,
)
def update_submission_review_status(
    organization_id: UUID,
    submission_id: UUID,
    request: SubmissionStatusUpdateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return update_submission_status(
        db=db,
        organization_id=organization_id,
        submission_id=submission_id,
        new_status=request.status,
        user_id=UUID(str(current_user.id)),
    )