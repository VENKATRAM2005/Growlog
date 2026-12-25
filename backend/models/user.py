from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.orm import relationship

from backend.database import Base
from backend.utils.time import utcnow_naive


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    github_repo = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow_naive)
    tasks = relationship("Task", back_populates="user", cascade="all, delete-orphan")
