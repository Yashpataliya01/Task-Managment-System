from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.database.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False, unique= True, index=True)
    password = Column(String, nullable=False)
    role = Column(String(20), nullable=False)
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    