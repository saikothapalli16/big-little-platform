import uuid
from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from backend.app.database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
    )

    name: Mapped[str] = mapped_column(
        String,
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    organization_memberships = relationship(
        "OrganizationMember",
        back_populates="user",
    )

    family_memberships = relationship(
        "FamilyMember",
        back_populates="user",
    )

    submitted_submissions = relationship(
        "Submission",
        foreign_keys="Submission.submitted_by",
        back_populates="submitter",
    )

    reviewed_submissions = relationship(
        "Submission",
        foreign_keys="Submission.reviewed_by",
        back_populates="reviewer",
    )