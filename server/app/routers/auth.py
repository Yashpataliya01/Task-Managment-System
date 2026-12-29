from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.schemas.user import EmployeeCreate, LoginResponse, UserCreate, UserLogin, UserResponse
from app.services.user import create_employee, create_user, login_user

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    return create_user(db, user_data)


@router.post(
    "/register/employee",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_employee(user_data: EmployeeCreate, db: Session = Depends(get_db)):
    return create_employee(db, user_data)


@router.post("/login", response_model=LoginResponse)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    return login_user(db, login_data)
