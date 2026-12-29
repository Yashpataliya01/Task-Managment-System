from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.task import StatusEnum as ModelStatusEnum, Task
from app.models.user import User
from app.schemas.task import StatusEnum, TaskCreate, TaskStatusUpdate, TaskUpdate


def _to_model_status(value: StatusEnum) -> ModelStatusEnum:
    return ModelStatusEnum(value.value)


def _ensure_user_exists(db: Session, user_id: int, label: str) -> None:
    if not db.get(User, user_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{label} user not found.",
        )


def get_all_tasks(
    db: Session,
    status_filter: StatusEnum | None = None,
    assigned_to: int | None = None,
    skip: int = 0,
    limit: int = 100,
) -> list[Task]:
    stmt = select(Task).order_by(Task.id.desc())
    if status_filter is not None:
        stmt = stmt.where(Task.status == _to_model_status(status_filter))
    if assigned_to is not None:
        stmt = stmt.where(Task.assigned_to == assigned_to)
    stmt = stmt.offset(skip).limit(limit)
    return list(db.execute(stmt).scalars().all())


def get_task_by_id(db: Session, task_id: int) -> Task:
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )
    return task


def create_task(db: Session, task_data: TaskCreate) -> Task:
    _ensure_user_exists(db, task_data.assigned_by, "Assigner")
    _ensure_user_exists(db, task_data.assigned_to, "Assignee")

    new_task = Task(
        title=task_data.title.strip(),
        description=task_data.description.strip(),
        category=(task_data.category or "General").strip()[:50],
        priority=task_data.priority.value,
        estimated_hours=task_data.estimated_hours,
        acceptance_criteria=(
            task_data.acceptance_criteria.strip()
            if task_data.acceptance_criteria
            else None
        ),
        assigned_by=task_data.assigned_by,
        assigned_to=task_data.assigned_to,
        status=_to_model_status(task_data.status),
        due_date=task_data.due_date,
    )

    try:
        db.add(new_task)
        db.commit()
        db.refresh(new_task)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not create task due to database constraint.",
        ) from exc
    return new_task


def create_tasks_batch(db: Session, tasks_data: list[TaskCreate]) -> list[Task]:
    if not tasks_data:
        return []
    checked_users: set[int] = set()
    new_tasks: list[Task] = []
    for item in tasks_data:
        if item.assigned_by not in checked_users:
            _ensure_user_exists(db, item.assigned_by, "Assigner")
            checked_users.add(item.assigned_by)
        if item.assigned_to not in checked_users:
            _ensure_user_exists(db, item.assigned_to, "Assignee")
            checked_users.add(item.assigned_to)

        new_tasks.append(
            Task(
                title=item.title.strip(),
                description=item.description.strip(),
                category=(item.category or "General").strip()[:50],
                priority=item.priority.value,
                estimated_hours=item.estimated_hours,
                acceptance_criteria=(
                    item.acceptance_criteria.strip() if item.acceptance_criteria else None
                ),
                assigned_by=item.assigned_by,
                assigned_to=item.assigned_to,
                status=_to_model_status(item.status),
                due_date=item.due_date,
            )
        )

    try:
        db.add_all(new_tasks)
        db.commit()
        for task in new_tasks:
            db.refresh(task)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not create tasks due to database constraint.",
        ) from exc
    return new_tasks


def update_task(db: Session, task_id: int, task_data: TaskUpdate) -> Task:
    task = get_task_by_id(db, task_id)
    updates = task_data.model_dump(exclude_unset=True)

    if "assigned_to" in updates and updates["assigned_to"] is not None:
        _ensure_user_exists(db, updates["assigned_to"], "Assignee")

    for field, value in updates.items():
        if field == "priority" and value is not None:
            setattr(task, field, value.value if hasattr(value, "value") else str(value))
        elif isinstance(value, str):
            setattr(task, field, value.strip())
        else:
            setattr(task, field, value)

    try:
        db.commit()
        db.refresh(task)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not update task.",
        ) from exc
    return task


def update_task_status(db: Session, task_id: int, status_data: TaskStatusUpdate) -> Task:
    task = get_task_by_id(db, task_id)
    task.status = _to_model_status(status_data.status)
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task_id: int) -> None:
    task = get_task_by_id(db, task_id)
    db.delete(task)
    db.commit()
