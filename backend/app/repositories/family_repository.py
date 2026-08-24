from uuid import UUID

from sqlalchemy.orm import Session

from backend.app.models.family import Family
from backend.app.models.family_member import FamilyMember


def get_family_by_id(
    db: Session,
    family_id: UUID
):
    return (
        db.query(Family)
        .filter(
            Family.id == family_id
        )
        .first()
    )


def get_families_by_organization(
    db: Session,
    organization_id: UUID
):
    return (
        db.query(Family)
        .filter(
            Family.organization_id == organization_id
        )
        .all()
    )


def user_is_family_member(
    db: Session,
    family_id: UUID,
    user_id: UUID
):
    membership = (
        db.query(FamilyMember)
        .filter(
            FamilyMember.family_id == family_id,
            FamilyMember.user_id == user_id
        )
        .first()
    )

    return membership is not None


def get_family_members(
    db: Session,
    family_id: UUID
):
    return (
        db.query(FamilyMember)
        .filter(
            FamilyMember.family_id == family_id
        )
        .all()
    )


def get_user_families_by_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    return (
        db.query(Family)
        .join(
            FamilyMember,
            FamilyMember.family_id == Family.id
        )
        .filter(
            Family.organization_id == organization_id,
            FamilyMember.user_id == user_id
        )
        .all()
    )