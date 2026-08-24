from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.repositories.organization_repository import (
    get_organization_membership,
)


def require_organization_member(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    membership = get_organization_membership(
        db,
        organization_id,
        user_id
    )

    if membership is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a member of this organization"
        )

    return membership


def require_organization_admin(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    membership = require_organization_member(
        db,
        organization_id,
        user_id
    )

    if membership.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return membership