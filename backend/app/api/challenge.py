from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.schemas.challenge import (
    ChallengeCreateRequest,
    ChallengeResponse,
    ChallengeUpdateRequest,
)
from backend.app.services.challenge_service import (
    create_challenge_for_organization,
    get_all_challenges_for_organization,
    get_challenge_for_organization,
    get_challenges_for_organization,
    get_completed_challenges_for_family,
    update_challenge_for_organization,
)


router = APIRouter(
    prefix="/organizations",
    tags=["challenges"],
)


@router.get(
    "/{organization_id}/challenges",
    response_model=list[ChallengeResponse],
)
def get_organization_challenges(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_challenges_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/admin/challenges",
    response_model=list[ChallengeResponse],
)
def get_organization_admin_challenges(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_all_challenges_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/challenges/{challenge_id}",
    response_model=ChallengeResponse,
)
def get_organization_challenge(
    organization_id: UUID,
    challenge_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_challenge_for_organization(
        db=db,
        organization_id=organization_id,
        challenge_id=challenge_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/families/{family_id}/challenges/completed",
    response_model=list[ChallengeResponse],
)
def get_family_completed_challenges(
    organization_id: UUID,
    family_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_completed_challenges_for_family(
        db=db,
        organization_id=organization_id,
        family_id=family_id,
        user_id=UUID(str(current_user.id)),
    )


@router.post(
    "/{organization_id}/challenges",
    response_model=ChallengeResponse,
)
def create_organization_challenge(
    organization_id: UUID,
    request: ChallengeCreateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return create_challenge_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
        title=request.title,
        description=request.description,
        points=request.points,
    )


@router.patch(
    "/{organization_id}/challenges/{challenge_id}",
    response_model=ChallengeResponse,
)
def update_organization_challenge(
    organization_id: UUID,
    challenge_id: UUID,
    request: ChallengeUpdateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return update_challenge_for_organization(
        db=db,
        organization_id=organization_id,
        challenge_id=challenge_id,
        user_id=UUID(str(current_user.id)),
        title=request.title,
        description=request.description,
        points=request.points,
        active=request.active,
    )
