# backend/app/services/family_service.py

from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.repositories.family_repository import (
    get_family_by_id,
    get_families_by_organization,
    get_family_members,
    get_user_families_by_organization,
    user_is_family_member,
)

from backend.app.services.authorization_service import (
    require_organization_member,
)


def get_families_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    # Any organization member can view the organization's families
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    return get_families_by_organization(
        db,
        organization_id
    )


def get_user_families_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    # User must belong to the organization
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    return get_user_families_by_organization(
        db,
        organization_id,
        user_id
    )


def get_family_for_user(
    db: Session,
    organization_id: UUID,
    family_id: UUID,
    user_id: UUID
):
    # Get organization membership so we can also check admin role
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

    # Prevent access to a family from another organization
    if family.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Family does not belong to this organization"
        )

    is_family_member = user_is_family_member(
        db,
        family_id,
        user_id
    )

    is_admin = membership.role == "admin"

    # Family members can view their family.
    # Organization admins can view any family.
    if not is_family_member and not is_admin:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view this family"
        )

    return family


def get_members_for_family(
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

    is_family_member = user_is_family_member(
        db,
        family_id,
        user_id
    )

    is_admin = membership.role == "admin"

    if not is_family_member and not is_admin:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view members of this family"
        )

    return get_family_members(
        db,
        family_id
    )