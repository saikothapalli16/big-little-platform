from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.schemas.event import (
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
)
from backend.app.services.event_service import (
    create_event_for_organization,
    get_event_for_organization,
    get_events_for_organization,
    update_event_for_organization,
)


router = APIRouter(
    prefix="/organizations",
    tags=["events"],
)


@router.get(
    "/{organization_id}/events",
    response_model=list[EventResponse],
)
def get_organization_events(
    organization_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_events_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
    )


@router.get(
    "/{organization_id}/events/{event_id}",
    response_model=EventResponse,
)
def get_organization_event(
    organization_id: UUID,
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_event_for_organization(
        db=db,
        organization_id=organization_id,
        event_id=event_id,
        user_id=UUID(str(current_user.id)),
    )


@router.post(
    "/{organization_id}/events",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_organization_event(
    organization_id: UUID,
    request: EventCreateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return create_event_for_organization(
        db=db,
        organization_id=organization_id,
        user_id=UUID(str(current_user.id)),
        name=request.name,
        description=request.description,
        starts_at=request.starts_at,
        ends_at=request.ends_at,
    )


@router.patch(
    "/{organization_id}/events/{event_id}",
    response_model=EventResponse,
)
def update_organization_event(
    organization_id: UUID,
    event_id: UUID,
    request: EventUpdateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return update_event_for_organization(
        db=db,
        organization_id=organization_id,
        event_id=event_id,
        user_id=UUID(str(current_user.id)),
        name=request.name,
        description=request.description,
        starts_at=request.starts_at,
        ends_at=request.ends_at,
    )