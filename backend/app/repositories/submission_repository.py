# backend/app/repositories/submission_repository.py

from sqlalchemy import func
from sqlalchemy.orm import Session
from datetime import datetime, timezone


from backend.app.models.submission import Submission


def get_latest_submission(
    db: Session,
    family_id,
    challenge_id
):
    return (
        db.query(Submission)
        .filter(
            Submission.family_id == family_id,
            Submission.challenge_id == challenge_id
        )
        .order_by(Submission.submitted_at.desc())
        .first()
    )

def get_submissions_by_family(
    db: Session,
    family_id):
    return (
        db.query(Submission)
        .filter(
            Submission.family_id == family_id,
        )
        .order_by(Submission.submitted_at.desc())
        .all()
    )


def get_submission_by_id(
    db: Session,
    submission_id
):
    return (
        db.query(Submission)
        .filter(
            Submission.id == submission_id,
        )
        .first()
    )

def get_pending_submissions_by_organization(
    db: Session,
    organization_id
):
    return (
        db.query(Submission)
        .filter(
            Submission.organization_id == organization_id,
            Submission.status == "pending"
        )
        .order_by(Submission.submitted_at.asc())
        .all()
    )

def create_submission(
    db: Session,
    organization_id,
    family_id,
    challenge_id,
    submitted_by,
    proof_path=None
):
    submission = Submission(
        organization_id=organization_id,
        family_id=family_id,
        challenge_id=challenge_id,
        submitted_by=submitted_by,
        proof_path=proof_path,
        status="pending"
    )

    db.add(submission)
    db.commit()
    db.refresh(submission)

    return submission



def update_submission_record(
    db: Session,
    submission_id,
    new_status,
    reviewer_id,
    reviewed_at
):
    submission = (
        db.query(Submission)
        .filter(
            Submission.id == submission_id,
        )
        .first()
    )

    if submission is None:
        return None

    submission.status = new_status
    submission.reviewed_by = reviewer_id
    submission.reviewed_at = reviewed_at
    db.commit()
    db.refresh(submission)

    return submission

