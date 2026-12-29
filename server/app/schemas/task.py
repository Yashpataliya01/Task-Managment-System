from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class StatusEnum(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    REVIEW = "review"
    COMPLETED = "completed"


class PriorityEnum(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class TaskCreate(BaseModel):
    title: str
    description: str
    category: str = "General"
    priority: PriorityEnum = PriorityEnum.MEDIUM
    estimated_hours: int = Field(default=4, ge=1, le=200)
    acceptance_criteria: Optional[str] = None
    assigned_by: int
    assigned_to: int
    status: StatusEnum = StatusEnum.PENDING
    due_date: datetime


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[PriorityEnum] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=200)
    acceptance_criteria: Optional[str] = None
    assigned_to: Optional[int] = None
    due_date: Optional[datetime] = None


class TaskStatusUpdate(BaseModel):
    status: StatusEnum


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str = "General"
    priority: str = "medium"
    estimated_hours: int = 4
    acceptance_criteria: Optional[str] = None
    assigned_by: int
    assigned_to: int
    status: StatusEnum
    due_date: datetime
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class AIGeneratedTask(BaseModel):
    title: str
    description: str
    category: str = "General"
    priority: PriorityEnum = PriorityEnum.MEDIUM
    estimated_hours: int = Field(default=4, ge=1, le=80)
    acceptance_criteria: str = ""
    suggested_due_days: int = Field(default=3, ge=1, le=60)


class AIGeneratedTaskList(BaseModel):
    tasks: list[AIGeneratedTask]


class AITaskGenerationResponse(BaseModel):
    reply: str
    filename: Optional[str] = None
    generated_tasks: list[AIGeneratedTask]
    created_tasks: list[TaskResponse] = []
