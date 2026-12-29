from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.task import StatusEnum
from app.models.user import User
from app.routers.user import get_current_user
from app.schemas.task import TaskCreate, TaskResponse, TaskStatusUpdate, TaskUpdate
from app.services.task import (
    create_task,
    create_tasks_batch,
    delete_task,
    get_all_tasks,
    get_task_by_id,
    update_task,
    update_task_status,
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("/", response_model=list[TaskResponse])
def list_tasks(
    status_filter: StatusEnum | None = Query(None, alias="status"),
    assigned_to: int | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return get_all_tasks(
        db,
        status_filter=status_filter,
        assigned_to=assigned_to,
        skip=skip,
        limit=limit,
    )


@router.get("/{task_id}", response_model=TaskResponse)
def read_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return get_task_by_id(db, task_id)


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_new_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return create_task(db, task_data)


@router.post("/batch", response_model=list[TaskResponse], status_code=status.HTTP_201_CREATED)
def create_batch_tasks(
    tasks_data: list[TaskCreate],
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return create_tasks_batch(db, tasks_data)


@router.patch("/{task_id}", response_model=TaskResponse)
def edit_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return update_task(db, task_id, task_data)


@router.patch("/{task_id}/status", response_model=TaskResponse)
def change_task_status(
    task_id: int,
    status_data: TaskStatusUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return update_task_status(db, task_id, status_data)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    delete_task(db, task_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
