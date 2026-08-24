from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.models.family import Family
from backend.app.models.submission import Submission
from backend.app.models.challenge import Challenge


def get_leaderboard_by_organization(
    db: Session,
    organization_id
):
    return (
        db.query(
            Family.id.label("id"),
            Family.name.label("name"),
            func.coalesce(
                func.sum(Challenge.points),
                0
            ).label("points")
        )
        .outerjoin(
            Submission,
            (Submission.family_id == Family.id)
            & (Submission.status == "approved")
        )
        .outerjoin(
            Challenge,
            Submission.challenge_id == Challenge.id
        )
        .filter(
            Family.organization_id == organization_id
        )
        .group_by(
            Family.id,
            Family.name
        )
        .order_by(
            func.coalesce(
                func.sum(Challenge.points),
                0
            ).desc()
        )
        .all()
    )