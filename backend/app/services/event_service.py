# backend/app/services/event_service.py

from datetime import datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.repositories.event_repository import (
    get_events_by_organization,
    get_event_by_id,
    create_event,
    update_event,
)

from backend.app.services.authorization_service import (
    require_organization_member,
    require_organization_admin,
)


def get_events_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID
):
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    return get_events_by_organization(
        db,
        organization_id
    )


def get_event_for_organization(
    db: Session,
    organization_id: UUID,
    event_id: UUID,
    user_id: UUID
):
    require_organization_member(
        db,
        organization_id,
        user_id
    )

    event = get_event_by_id(
        db,
        event_id
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    if event.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Event does not belong to this organization"
        )

    return event


def create_event_for_organization(
    db: Session,
    organization_id: UUID,
    user_id: UUID,
    name: str,
    description: str | None,
    starts_at: datetime,
    ends_at: datetime | None
):
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    if ends_at is not None and ends_at < starts_at:
        raise HTTPException(
            status_code=400,
            detail="Event end time cannot be before start time"
        )

    return create_event(
        db=db,
        name=name,
        description=description,
        starts_at=starts_at,
        ends_at=ends_at,
        organization_id=organization_id
    )


def update_event_for_organization(
    db: Session,
    organization_id: UUID,
    event_id: UUID,
    user_id: UUID,
    name: str | None = None,
    description: str | None = None,
    starts_at: datetime | None = None,
    ends_at: datetime | None = None
):
    require_organization_admin(
        db,
        organization_id,
        user_id
    )

    event = get_event_by_id(
        db,
        event_id
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    if event.organization_id != organization_id:
        raise HTTPException(
            status_code=403,
            detail="Event does not belong to this organization"
        )

    new_start = starts_at if starts_at is not None else event.starts_at
    new_end = ends_at if ends_at is not None else event.ends_at

    if new_end is not None and new_end < new_start:
        raise HTTPException(
            status_code=400,
            detail="Event end time cannot be before start time"
        )

    return update_event(
        db=db,
        event_id=event_id,
        name=name,
        description=description,
        starts_at=starts_at,
        ends_at=ends_at
    )