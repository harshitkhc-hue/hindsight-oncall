from pydantic import BaseModel, Field
class IncidentInput(BaseModel):
    incident_id: str = Field(min_length=2, max_length=80)
    service: str
    symptoms: str
    severity: str = "warning"
    root_cause_hint: str = "Unknown"
    database_cpu: float = Field(default=0, ge=0, le=100)
    database_pool_usage: float = Field(default=0, ge=0, le=100)
class ActionInput(BaseModel):
    proposed_action: str
class ResolveInput(BaseModel):
    root_cause: str
    failed_actions: list[str] = []
    successful_actions: list[str]
    architecture: str = "unknown"
    verified: bool = False
