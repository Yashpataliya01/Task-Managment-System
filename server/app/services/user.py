from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.user import EmployeeCreate, LoginResponse, UserCreate, UserLogin, UserResponse


def get_user_by_email(db: Session, email: str) -> User | None:
    stmt = select(User).where(func.lower(User.email) == email.strip().lower())
    return db.execute(stmt).scalar_one_or_none()


def get_user_by_id(db: Session, id: int) -> User | None:
    return db.get(User, id)


def get_all_user(db: Session, skip: int = 0, limit: int = 100) -> list[User]:
    stmt = select(User).offset(skip).limit(limit)
    return list(db.execute(stmt).scalars().all())

def get_all_managers_employee(db:Session, id:int) -> list[User]:
    stmt = select(User).where(User.manager_id == id)
    return list(db.execute(stmt).scalars().all())


def _save_new_user(
    db: Session,
    *,
    name: str,
    email: str,
    raw_password: str,
    role: str,
    manager_id: int | None,
) -> User:
    normalized_email = email.strip().lower()

    if get_user_by_email(db, normalized_email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already exists.",
        )

    if manager_id is not None and not get_user_by_id(db, manager_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Manager not found.",
        )

    new_user = User(
        name=name.strip(),
        email=normalized_email,
        password=hash_password(raw_password),
        role=role,
        manager_id=manager_id,
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not create user due to database constraint.",
        ) from exc

    return new_user


def create_user(db: Session, user_data: UserCreate) -> User:
    return _save_new_user(
        db,
        name=user_data.name,
        email=user_data.email,
        raw_password=user_data.password,
        role=user_data.role,
        manager_id=user_data.manager_id,
    )


def create_employee(db: Session, user_data: EmployeeCreate) -> User:
    return _save_new_user(
        db,
        name=user_data.name,
        email=user_data.email,
        raw_password=user_data.email + user_data.name,
        role=user_data.role,
        manager_id=user_data.manager_id,
    )


def login_user(db: Session, login_data: UserLogin) -> LoginResponse:
    user = get_user_by_email(db, login_data.email)

    if not user or not verify_password(login_data.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(user.id)
    return LoginResponse(
        access_token=access_token,
        user=UserResponse.model_validate(user),
    )
