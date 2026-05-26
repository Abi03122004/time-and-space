from sqlalchemy import Column, Integer, String, Text, DateTime
from app.database import Base
import datetime

class AnalysisHistory(Base):
    __tablename__ = "analysis_history"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(100), default="solution.py")
    code = Column(Text, nullable=False)
    time_complexity = Column(String(50), nullable=False)
    space_complexity = Column(String(50), nullable=False)
    confidence = Column(Integer, default=100)
    details = Column(Text)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
