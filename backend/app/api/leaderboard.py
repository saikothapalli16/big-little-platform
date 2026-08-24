from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.services.leaderboard_service import (
    get_leaderboard_for_organization,
)
from backend.app.schemas.leaderboard import LeaderboardEntryResponse


router = APIRouter(
    prefix="/organizations",
    tags=["leaderboard"]
)


@router.get(
    "/{organization_id}/leaderboard",
    response_model=list[LeaderboardEntryResponse]
)
def get_organization_leaderboard(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return get_leaderboard_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id))
    )