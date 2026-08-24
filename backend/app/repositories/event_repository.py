from sqlalchemy.orm import Session

from backend.app.models.event import Event


def get_events_by_organization(
    db: Session,
    organization_id
):
    return (
        db.query(Event)
        .filter(
            Event.organization_id == organization_id
        )
        .order_by(Event.starts_at)
        .all()
    )


def get_event_by_id(
    db: Session,
    event_id
):
    return (
        db.query(Event)
        .filter(
            Event.id == event_id
        )
        .first()
    )


def create_event(
    db: Session,
    name,
    description,
    starts_at,
    ends_at,
    organization_id
):
    new_event = Event(
        name=name,
        description=description,
        starts_at=starts_at,
        ends_at=ends_at,
        organization_id=organization_id
    )

    db.add(new_event)
    db.commit()
    db.refresh(new_event)

    return new_event


def update_event(
    db: Session,
    event_id,
    name=None,
    description=None,
    starts_at=None,
    ends_at=None
):
    event = get_event_by_id(
        db,
        event_id
    )

    if event is None:
        return None

    if name is not None:
        event.name = name

    if description is not None:
        event.description = description

    if starts_at is not None:
        event.starts_at = starts_at

    if ends_at is not None:
        event.ends_at = ends_at

    db.commit()
    db.refresh(event)

    return event