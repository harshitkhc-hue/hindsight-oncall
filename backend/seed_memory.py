import json
from pathlib import Path
from app.db import Base, engine, SessionLocal
from app.models import Incident
from app.services.memory import ensure_bank, retain

Base.metadata.create_all(bind=engine)
ensure_bank()
data = json.loads((Path(__file__).resolve().parents[1] / "sample_data" / "incidents.json").read_text(encoding="utf-8"))
db = SessionLocal()
try:
    for item in data:
        if not db.query(Incident).filter_by(incident_id=item["incident_id"]).first():
            db.add(Incident(
                incident_id=item["incident_id"], service=item["service"],
                severity=item["severity"], status="resolved", symptoms=item["symptoms"],
                root_cause_hint=item["root_cause"]
            ))
        retain(item, "Synthetic hackathon seed post-mortem: " + json.dumps(item))
    db.commit()
    print(f"Seeded {len(data)} synthetic incidents into SQLite and Hindsight.")
finally:
    db.close()
