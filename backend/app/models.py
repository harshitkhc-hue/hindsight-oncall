from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Float
from app.db import Base

class Incident(Base):
    __tablename__ = "incidents"
    id = Column(Integer, primary_key=True)
    incident_id = Column(String(80), unique=True, index=True)
    service = Column(String(120))
    severity = Column(String(30), default="warning")
    status = Column(String(30), default="investigating")
    symptoms = Column(Text)
    root_cause_hint = Column(Text, default="Unknown")
    database_cpu = Column(Float, default=0)
    database_pool_usage = Column(Float, default=0)
    investigation = Column(Text, default="{}")
    memories = Column(Text, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)

class ActionReview(Base):
    __tablename__ = "action_reviews"
    id = Column(Integer, primary_key=True)
    incident_id = Column(String(80), index=True)
    proposed_action = Column(Text)
    risk_level = Column(String(30))
    result = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class Postmortem(Base):
    __tablename__ = "postmortems"
    id = Column(Integer, primary_key=True)
    incident_id = Column(String(80), index=True)
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
