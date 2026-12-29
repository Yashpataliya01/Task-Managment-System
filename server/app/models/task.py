from enum import Enum as PyEnum

from sqlalchemy import Column, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.sql import func
from app.database.database import Base


class StatusEnum(PyEnum):
    PENDING = "pending"
    ACTIVE = "active"
    REVIEW = "review"
    COMPLETED = "completed"


class PriorityEnum(PyEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(250), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False, default="General", server_default="General")
    priority = Column(String(20), nullable=False, default="medium", server_default="medium")
    estimated_hours = Column(Integer, nullable=False, default=4, server_default="4")
    acceptance_criteria = Column(Text, nullable=True)

    assigned_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=False)

    status = Column(
        Enum(StatusEnum, name="status_enum"),
        default=StatusEnum.PENDING,
        nullable=False,
    )

    due_date = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=True)
