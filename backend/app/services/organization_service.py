# backend/app/services/organization_service.py

from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.repositories.organization_repository import (
    get_organization_by_id,
    get_organization_members,
    get_user_organizations,
)

from backend.app.services.authorization_service import (
    require_organization_member,
    require_organization_admin,
)


def get_organizations_for_user(
    db: Session,
    user_id: UUID
):
    return get_user_organizations(
        db,
        user_id
    )


def get_organization_for_user(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    membership = require_organization_member(
        db,
        organization_id,
        user_id
    )

    organization = get_organization_by_id(
        db,
        organization_id
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found"
        )

    organization.membership_role = membership.role

    return organization


def get_members_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    return get_organization_members(
        db,
        organization_id
    )