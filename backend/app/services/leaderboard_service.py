from uuid import UUID

from sqlalchemy.orm import Session

from backend.app.repositories.leaderboard_repository import (
    get_leaderboard_by_organization,
)
from backend.app.services.authorization_service import (
    require_organization_member,
)


def get_leaderboard_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    # Ensure the user belongs to the organization
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    return get_leaderboard_by_organization(
        db,
        organization_id
    )