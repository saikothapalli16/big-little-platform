from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.schemas.organization import (
    OrganizationMemberResponse,
    OrganizationResponse,
)
from backend.app.services.organization_service import (
    get_members_for_organization,
    get_organization_for_user,
    get_organizations_for_user,
)


router = APIRouter(
    prefix="/organizations",
    tags=["organizations"],
)


@router.get(
    "",
    response_model=list[OrganizationResponse],
)
def get_organizations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_organizations_for_user(
        db=db,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}",
    response_model=OrganizationResponse,
)
def get_organization(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_organization_for_user(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/members",
    response_model=list[OrganizationMemberResponse],
)
def get_organization_members(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_members_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )