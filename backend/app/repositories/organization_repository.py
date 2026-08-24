from sqlalchemy.orm import Session

from backend.app.models.organization import Organization
from backend.app.models.organization_member import OrganizationMember

def get_organization_by_id(
    db: Session,
    organization_id
):
    return (
        db.query(Organization)
        .filter(
            Organization.id == organization_id,
        )
        .first()
    )

def get_organization_membership(
    db: Session,
    organization_id,
    user_id
):
    return (
        db.query(OrganizationMember)
        .filter(
            OrganizationMember.organization_id == organization_id,
            OrganizationMember.user_id == user_id
        )
        .first()
    )

def get_organization_members(
    db: Session,
    organization_id
):
    return (
        db.query(OrganizationMember)
        .filter(
            OrganizationMember.organization_id == organization_id,
        )
        .all()
    )

def get_user_organizations(
    db: Session,
    user_id
):
    return (
        db.query(Organization)
        .join(OrganizationMember, Organization.id == OrganizationMember.organization_id)
        .filter(
            OrganizationMember.user_id == user_id
        )
        .all()
    )