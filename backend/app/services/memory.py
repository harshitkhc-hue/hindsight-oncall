from hindsight_client import Hindsight
from app.config import HINDSIGHT_URL, BANK_ID
client = Hindsight(base_url=HINDSIGHT_URL, timeout=60)

def ensure_bank():
    try:
        client.create_bank(
            bank_id=BANK_ID,
            name="Hindsight On-Call",
            mission="Remember production incident symptoms, root causes, environment, failed actions, successful fixes and verified outcomes.",
            disposition={"skepticism":4, "literalism":4, "empathy":1}
        )
    except Exception as exc:
        print("Hindsight bank setup note (it may already exist):", exc)

def recall(query: str) -> list[dict]:
    response = client.recall(bank_id=BANK_ID, query=query, budget="high", max_tokens=3500)
    return [{"text": item.text, "type": getattr(item, "type", "unknown")} for item in response.results]

def retain(record: dict, postmortem: str):
    content = (
        f"Incident: {record['incident_id']}\nService: {record['service']}\n"
        f"Symptoms: {record['symptoms']}\nRoot cause: {record['root_cause']}\n"
        f"Failed actions: {record['failed_actions']}\nSuccessful actions: {record['successful_actions']}\n"
        f"Architecture: {record['architecture']}\nVerified: {record['verified']}\nPostmortem: {postmortem}"
    )
    return client.retain(
        bank_id=BANK_ID, content=content,
        context="Verified production incident post-mortem",
        metadata={"incident_id":record["incident_id"], "service":record["service"]}
    )

def reflect():
    result = client.reflect(
        bank_id=BANK_ID,
        query="Identify recurring root causes, successful and failed fixes, and the conditions that explain different outcomes. Cite remembered evidence and uncertainty.",
        budget="mid"
    )
    return result.text
