from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.user import User
from app.routers.user import get_current_user
from app.schemas.task import AITaskGenerationResponse, StatusEnum, TaskCreate
from app.services.ai import create_task_ai
from app.services.task import create_task

router = APIRouter(prefix="/ai", tags=["AI"])
MAX_PDF_BYTES = 10 * 1024 * 1024  # 10 MB


@router.post("/generate-tasks", response_model=AITaskGenerationResponse)
async def generate_tasks_from_pdf(
    file: UploadFile | None = File(None),
    instruction: str = Form(""),
    auto_create: bool = Form(False),
    assigned_to: int | None = Form(None),
    due_date: datetime | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pdf_bytes: bytes | None = None
    filename: str | None = None

    if file is not None and file.filename:
        filename = file.filename
        is_pdf = (
            file.content_type == "application/pdf"
            or filename.lower().endswith(".pdf")
        )
        if not is_pdf:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF files are supported.",
            )
        pdf_bytes = await file.read()
        if len(pdf_bytes) > MAX_PDF_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="PDF file exceeds 10 MB limit.",
            )

    ai_result = await create_task_ai(
        pdf_bytes=pdf_bytes,
        user_instruction=instruction,
    )

    created_tasks = []
    if auto_create:
        target_assignee = assigned_to or current_user.id
        now = datetime.now(timezone.utc)
        for item in ai_result.tasks:
            target_due = due_date or (now + timedelta(days=item.suggested_due_days))
            saved = create_task(
                db,
                TaskCreate(
                    title=item.title[:250],
                    description=item.description,
                    category=item.category,
                    priority=item.priority,
                    estimated_hours=item.estimated_hours,
                    acceptance_criteria=item.acceptance_criteria or None,
                    assigned_by=current_user.id,
                    assigned_to=target_assignee,
                    status=StatusEnum.PENDING,
                    due_date=target_due,
                ),
            )
            created_tasks.append(saved)

    count = len(ai_result.tasks)
    source = f'"{filename}"' if filename else "your prompt"
    reply = (
        f"Created {len(created_tasks)} full tasks from {source} and saved them to your workspace."
        if auto_create
        else f"Generated {count} detailed tasks from {source}. Assign each task to a team member or save selected ones."
    )

    return AITaskGenerationResponse(
        reply=reply,
        filename=filename,
        generated_tasks=ai_result.tasks,
        created_tasks=created_tasks,
    )
