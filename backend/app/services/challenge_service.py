# backend/app/services/challenge_service.py

from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.repositories.challenge_repository import (
    get_challenges_by_organization,
    get_active_challenges_by_organization,
    get_completed_challenges_by_family,
    get_challenge_by_id,
    create_challenge,
    update_challenge,
)

from backend.app.repositories.family_repository import (
    get_family_by_id,
    user_is_family_member,
)

from backend.app.services.authorization_service import (
    require_organization_member,
    require_organization_admin,
)


def get_challenges_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    # Any organization member can view active challenges
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    return get_active_challenges_by_organization(
        db,
        organization_id
    )


def get_all_challenges_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    # Only admins need access to active + inactive challenges
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    return get_challenges_by_organization(
        db,
        organization_id
    )


def get_challenge_for_organization(
    db: Session,
    organization_id: UUID,
    challenge_id: UUID,
    user_id: UUID
):
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    challenge = get_challenge_by_id(
        db,
        challenge_id
    )

    if challenge is None:
        raise HTTPException(
            status_code=404,
            detail="Challenge not found"
        )

    if challenge.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Challenge does not belong to this organization"
        )

    return challenge


def get_completed_challenges_for_family(
    db: Session,
    organization_id: UUID,
    family_id: UUID,
    user_id: UUID
):
    membership = require_organization_member(
        db,
        organization_id,
        user_id
    )

    family = get_family_by_id(
        db,
        family_id
    )

    if family is None:
        raise HTTPException(
            status_code=404,
            detail="Family not found"
        )

    if family.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Family does not belong to this organization"
        )

    # Family members can view their completed challenges.
    # Admins can view completed challenges for any family.
    is_family_member = user_is_family_member(
        db,
        family_id,
        user_id
    )

    is_admin = membership.role == "admin"

    if not is_family_member and not is_admin:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view this family's completed challenges"
        )

    return get_completed_challenges_by_family(
        db,
        family_id
    )


def create_challenge_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID,
    title: str,
    description: str | None,
    points: int
):
    # Only admins can create challenges
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    if points < 0:
        raise HTTPException(
            status_code=400,
            detail="Challenge points cannot be negative"
        )

    return create_challenge(
        db=db,
        title=title,
        description=description,
        points=points,
        organization_id=organization_id
    )


def update_challenge_for_organization(
    db: Session,
    organization_id: UUID,
    challenge_id: UUID,
    user_id: UUID,
    title: str | None = None,
    description: str | None = None,
    points: int | None = None,
    active: bool | None = None
):
    # Only admins can update challenges
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    challenge = get_challenge_by_id(
        db,
        challenge_id
    )

    if challenge is None:
        raise HTTPException(
            status_code=404,
            detail="Challenge not found"
        )

    if challenge.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Challenge does not belong to this organization"
        )

    if points is not None and points < 0:
        raise HTTPException(
            status_code=400,
            detail="Challenge points cannot be negative"
        )

    return update_challenge(
        db=db,
        challenge_id=challenge_id,
        title=title,
        description=description,
        points=points,
        active=active
    )