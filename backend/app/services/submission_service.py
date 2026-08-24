# backend/app/services/submission_service.py

from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.repositories.submission_repository import (
    get_latest_submission,
    create_submission,
    get_pending_submissions_by_organization,
    get_submission_by_id,
    get_submissions_by_family,
    update_submission_record,
)

from backend.app.repositories.family_repository import (
    get_family_by_id,
    user_is_family_member,
)

from backend.app.repositories.challenge_repository import (
    get_challenge_by_id,
)

from backend.app.services.authorization_service import (
    require_organization_member,
    require_organization_admin,
)


def submit_challenge(
    db: Session,
    organization_id: UUID,
    family_id: UUID,
    challenge_id: UUID,
    user_id: UUID,
    proof_path=None,
):
    # Make sure user belongs to organization
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    # Get family
    family = get_family_by_id(
        db,
        family_id
    )

    if family is None:
        raise HTTPException(
            status_code=404,
            detail="Family not found"
        )

    # Make sure family belongs to organization
    if family.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Family does not belong to this organization"
        )

    # Make sure user belongs to family
    if not user_is_family_member(
        db,
        family_id,
        user_id
    ):
        raise HTTPException(
            status_code=403,
            detail="You are not a member of this family"
        )

    # Get challenge
    challenge = get_challenge_by_id(
        db,
        challenge_id
    )

    if challenge is None:
        raise HTTPException(
            status_code=404,
            detail="Challenge not found"
        )

    # Make sure challenge belongs to organization
    if challenge.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Challenge does not belong to this organization"
        )

    # Do not allow submissions for inactive challenges
    if not challenge.active:
        raise HTTPException(
            status_code=409,
            detail="This challenge is not active"
        )

    # Check previous submission for this family/challenge
    latest_submission = get_latest_submission(
        db,
        family_id,
        challenge_id
    )

    if latest_submission is not None:

        if latest_submission.status == "pending":
            raise HTTPException(
                status_code=409,
                detail="This challenge already has a pending submission"
            )

        if latest_submission.status == "approved":
            raise HTTPException(
                status_code=409,
                detail="This challenge has already been completed"
            )

        # If rejected, family is allowed to submit again

    return create_submission(
        db=db,
        organization_id=organization_id,
        family_id=family_id,
        challenge_id=challenge_id,
        submitted_by=user_id,
        proof_path=proof_path,
    )


def update_submission_status(
    db: Session,
    organization_id: UUID,
    submission_id: UUID,
    new_status: str,
    user_id: UUID
):
    # Only approved/rejected are valid review actions
    if new_status not in ("approved", "rejected"):
        raise HTTPException(
            status_code=400,
            detail="Status must be approved or rejected"
        )

    # Only organization admins can review submissions
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    # Get submission
    submission = get_submission_by_id(
        db,
        submission_id
    )

    if submission is None:
        raise HTTPException(
            status_code=404,
            detail="Submission not found"
        )

    # Make sure submission belongs to organization
    if submission.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Submission does not belong to this organization"
        )

    # Only pending submissions can be reviewed
    if submission.status != "pending":
        raise HTTPException(
            status_code=409,
            detail="Only pending submissions can be updated"
        )

    return update_submission_record(
        db,
        submission_id,
        new_status,
        user_id,
        datetime.now(timezone.utc)
    )


def get_family_submissions(
    db: Session,
    organization_id: UUID,
    family_id: UUID,
    user_id: UUID
):
    # User must at least belong to the organization
    membership = require_organization_member(
        db,
        organization_id,
        user_id
    )

    # Get family
    family = get_family_by_id(
        db,
        family_id
    )

    if family is None:
        raise HTTPException(
            status_code=404,
            detail="Family not found"
        )

    # Make sure family belongs to organization
    if family.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Family does not belong to this organization"
        )

    # Family members can view their own submissions.
    # Organization admins can view any family's submissions.
    is_family_member = user_is_family_member(
        db,
        family_id,
        user_id
    )

    is_admin = membership.role == "admin"

    if not is_family_member and not is_admin:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view submissions for this family"
        )

    return get_submissions_by_family(
        db,
        family_id
    )


def get_pending_submissions_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    # Only admins can view the organization's pending queue
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    return get_pending_submissions_by_organization(
        db,
        organization_id
    )