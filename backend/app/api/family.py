from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.schemas.family import FamilyMemberResponse, FamilyResponse
from backend.app.services.family_service import (
    get_families_for_organization,
    get_family_for_user,
    get_members_for_family,
    get_user_families_for_organization,
)


router = APIRouter(
    prefix="/organizations",
    tags=["families"],
)


@router.get(
    "/{organization_id}/families",
    response_model=list[FamilyResponse],
)
def get_organization_families(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_families_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/my-families",
    response_model=list[FamilyResponse],
)
def get_my_families(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_user_families_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/families/{family_id}",
    response_model=FamilyResponse,
)
def get_organization_family(
    organization_id: UUID,
    family_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_family_for_user(
        db=db,
        organization_id=organization_id,
        family_id=family_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/families/{family_id}/members",
    response_model=list[FamilyMemberResponse],
)
def get_organization_family_members(
    organization_id: UUID,
    family_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_members_for_family(
        db=db,
        organization_id=organization_id,
        family_id=family_id,
        user_id=UUID(str(current_user.id)),
    )
