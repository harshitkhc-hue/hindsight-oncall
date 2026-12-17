import json, hashlib
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from prometheus_client import Gauge, make_asgi_app
from app.config import CORS_ORIGINS
from app.db import Base, engine, get_db
from app.models import Incident, ActionReview, Postmortem
from app.schemas import IncidentInput, ActionInput, ResolveInput
from app.services.agents import investigator, decision_guardian, learning_agent
from app.services.memory import reflect

Base.metadata.create_all(bind=engine)
app = FastAPI(title="Hindsight On-Call", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.mount("/metrics", make_asgi_app())

demo_error_rate = Gauge("demo_payment_error_rate", "Synthetic payment error rate for hackathon demo")
demo_error_rate.set(0)

def incident_dict(row):
    return {
        "incident_id":row.incident_id, "service":row.service, "severity":row.severity,
        "status":row.status, "symptoms":row.symptoms, "root_cause_hint":row.root_cause_hint,
        "database_cpu":row.database_cpu, "database_pool_usage":row.database_pool_usage
    }

@app.get("/health")
def health():
    return {"status":"ok", "service":"hindsight-oncall"}

@app.get("/api/incidents")
def list_incidents(db: Session = Depends(get_db)):
    rows = db.query(Incident).order_by(Incident.id.desc()).all()
    return [{**incident_dict(r), "investigation":json.loads(r.investigation or "{}"), "memories":json.loads(r.memories or "[]")} for r in rows]

@app.post("/api/incidents/investigate")
def create_incident(data: IncidentInput, db: Session = Depends(get_db)):
    if db.query(Incident).filter_by(incident_id=data.incident_id).first():
        raise HTTPException(409, "Incident ID already exists")
    row = Incident(**data.model_dump())
    db.add(row); db.commit(); db.refresh(row)
    try:
        result = investigator(incident_dict(row))
        row.investigation = json.dumps(result["analysis"])
        row.memories = json.dumps(result["memories"])
        db.commit()
        return {"incident":incident_dict(row), **result}
    except Exception as exc:
        row.status = "investigation_error"; db.commit()
        raise HTTPException(502, str(exc))

@app.post("/api/incidents/{incident_id}/evaluate")
def evaluate(incident_id: str, data: ActionInput, db: Session = Depends(get_db)):
    row = db.query(Incident).filter_by(incident_id=incident_id).first()
    if not row: raise HTTPException(404, "Incident not found")
    try:
        result = decision_guardian(incident_dict(row), data.proposed_action, json.loads(row.memories or "[]"))
        db.add(ActionReview(incident_id=incident_id, proposed_action=data.proposed_action,
                            risk_level=result.get("risk_level","unknown"), result=json.dumps(result)))
        db.commit()
        return result
    except Exception as exc:
        raise HTTPException(502, str(exc))

@app.post("/api/incidents/{incident_id}/resolve")
def resolve(incident_id: str, data: ResolveInput, db: Session = Depends(get_db)):
    row = db.query(Incident).filter_by(incident_id=incident_id).first()
    if not row: raise HTTPException(404, "Incident not found")
    resolution = data.model_dump()
    try:
        post = learning_agent(incident_dict(row), resolution)
        db.add(Postmortem(incident_id=incident_id, content=post))
        row.status = "resolved" if data.verified else "awaiting_verification"
        db.commit()
        return {"incident_id":incident_id, "status":row.status, "postmortem":post, "memory_retained":data.verified}
    except Exception as exc:
        db.rollback()
        raise HTTPException(502, str(exc))

@app.get("/api/memory/reflect")
def memory_reflect():
    try: return {"reflection":reflect()}
    except Exception as exc: raise HTTPException(502, str(exc))

@app.post("/api/demo/trigger")
def trigger_demo():
    demo_error_rate.set(0.35)
    return {"message":"Synthetic error rate raised; wait for Prometheus alert evaluation."}

@app.post("/api/demo/reset")
def reset_demo():
    demo_error_rate.set(0)
    return {"message":"Synthetic metric reset."}

@app.post("/api/alerts/webhook")
async def alertmanager_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.json()
    output = []
    for alert in payload.get("alerts", []):
        labels = alert.get("labels", {})
        annotations = alert.get("annotations", {})
        fp = alert.get("fingerprint") or hashlib.sha256(json.dumps(labels,sort_keys=True).encode()).hexdigest()
        if alert.get("status") == "resolved":
            output.append({"fingerprint":fp,"status":"resolved"}); continue
        incident_id = "PROM-" + fp[:10]
        if db.query(Incident).filter_by(incident_id=incident_id).first():
            output.append({"incident_id":incident_id,"status":"duplicate_ignored"}); continue
        row = Incident(
            incident_id=incident_id, service=labels.get("service",labels.get("job","unknown")),
            severity=labels.get("severity","warning"), symptoms=annotations.get("description",annotations.get("summary","Prometheus alert")),
            root_cause_hint="Unknown"
        )
        db.add(row); db.commit(); db.refresh(row)
        try:
            result = investigator(incident_dict(row))
            row.investigation = json.dumps(result["analysis"])
            row.memories = json.dumps(result["memories"])
            db.commit()
        except Exception as exc:
            row.status="investigation_error"; row.investigation=json.dumps({"error":str(exc)}); db.commit()
        output.append({"incident_id":incident_id,"status":row.status})
    return {"received":len(payload.get("alerts",[])),"results":output}
