
from sqlalchemy.orm import Session

from backend.app.models.challenge import Challenge
from backend.app.models.submission import Submission


def get_challenges_by_organization(
    db: Session,
    organization_id
):
    return (
        db.query(Challenge)
        .filter(
            Challenge.organization_id == organization_id,
        )
        .all()
    )

def get_active_challenges_by_organization(
    db: Session,
    organization_id
):
    return (
        db.query(Challenge)
        .filter(
            Challenge.organization_id == organization_id,
            Challenge.active == True
        )
        .all()
    )


def get_inactive_challenges_by_organization(
    db: Session,
    organization_id
):
    return (
        db.query(Challenge)
        .filter(
            Challenge.organization_id == organization_id,
            Challenge.active == False
        )
        .all()
    )

def get_completed_challenges_by_family(
    db: Session,
    family_id
):
    return (
        db.query(Challenge)
        .join(
            Submission,
            Submission.challenge_id == Challenge.id
        )
        .filter(
            Submission.family_id == family_id,
            Submission.status == "approved"
        )
        .distinct()
        .all()
    )

def get_challenge_by_id(
    db: Session,
    challenge_id
):
    return (
        db.query(Challenge)
        .filter(
            Challenge.id == challenge_id,
        )
        .first()
    )

def create_challenge(
    db: Session,
    title,
    description,
    points,
    organization_id
):
    new_challenge = Challenge(
        title=title,
        description=description,
        points=points,
        organization_id=organization_id
    )

    db.add(new_challenge)
    db.commit()
    db.refresh(new_challenge)

    return new_challenge

def update_challenge(
    db: Session,
    challenge_id,
    title=None,
    description=None,
    points=None,
    active=None
):
    challenge = get_challenge_by_id(
        db,
        challenge_id
    )

    if challenge is None:
        return None

    if title is not None:
        challenge.title = title

    if description is not None:
        challenge.description = description

    if points is not None:
        challenge.points = points

    if active is not None:
        challenge.active = active

    db.commit()
    db.refresh(challenge)

    return challenge