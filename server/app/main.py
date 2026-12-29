from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.database.database import Base, engine
from app.models.task import Task
from app.models.user import User
from app.routers.ai import router as ai_router
from app.routers.auth import router as auth_router
from app.routers.task import router as task_router
from app.routers.user import router as user_router


def _sync_schema() -> None:
    """Keep existing PostgreSQL/SQLite schema in sync with newly added columns/enum values."""
    inspector = inspect(engine)
    dialect = engine.dialect.name

    if dialect == "postgresql":
        with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
            has_enum = conn.execute(
                text("SELECT 1 FROM pg_type WHERE typname = 'status_enum'")
            ).scalar()
            if has_enum:
                conn.execute(text("ALTER TYPE status_enum ADD VALUE IF NOT EXISTS 'REVIEW'"))

    if not inspector.has_table("tasks"):
        return
    existing = {col["name"] for col in inspector.get_columns("tasks")}
    ts_type = "TIMESTAMP WITH TIME ZONE" if dialect == "postgresql" else "DATETIME"
    additions = {
        "category": "VARCHAR(50) NOT NULL DEFAULT 'General'",
        "priority": "VARCHAR(20) NOT NULL DEFAULT 'medium'",
        "estimated_hours": "INTEGER NOT NULL DEFAULT 4",
        "acceptance_criteria": "TEXT",
        "created_at": ts_type,
    }
    with engine.begin() as conn:
        for col, ddl in additions.items():
            if col not in existing:
                conn.execute(text(f"ALTER TABLE tasks ADD COLUMN {col} {ddl}"))


app = FastAPI(title="Task Management System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
_sync_schema()

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(task_router)
app.include_router(ai_router)


@app.get("/")
def hello():
    return {"message": "TaskFlow API is running", "docs": "/docs"}


@app.get("/health")
def health_check():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected", "dialect": engine.dialect.name}
