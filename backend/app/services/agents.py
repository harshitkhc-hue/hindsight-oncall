import json
from app.services.llm import ask, ask_json
from app.services.memory import recall, retain, reflect

def investigator(incident: dict) -> dict:
    memories = recall(
        f"{incident['service']} {incident['symptoms']} {incident.get('root_cause_hint','Unknown')}. "
        "Find similar incidents, root causes, environmental conditions and actions that succeeded or failed."
    )
    prompt = f"""
CURRENT INCIDENT: {json.dumps(incident)}
HISTORICAL HINDSIGHT MEMORIES: {json.dumps(memories)}
Return JSON keys:
probable_causes: array of {{cause,evidence,confidence}},
next_checks: array of strings,
historical_lessons: array of strings,
memory_match_summary: string,
missing_information: array of strings.
If no relevant memories exist, state that and reason only from current evidence.
"""
    analysis = ask_json(
        "You are a cautious Site Reliability Engineer. Separate facts from hypotheses. Never invent metrics, logs, memories or root causes.",
        prompt
    )
    return {"analysis":analysis, "memories":memories}

def decision_guardian(incident: dict, action: str, memories: list[dict]) -> dict:
    warnings = []
    if "connection pool" in action.lower() and incident.get("database_cpu",0) >= 85:
        warnings.append("Database CPU is already high; increasing connections may worsen contention. Check active connections and DB capacity first.")
    if "restart" in action.lower() and incident.get("database_pool_usage",0) >= 90:
        warnings.append("Pool usage is very high; a restart may hide symptoms without fixing a connection leak.")
    prompt = f"""
INCIDENT: {json.dumps(incident)}
PROPOSED ACTION: {action}
RULE WARNINGS: {json.dumps(warnings)}
HISTORICAL MEMORY: {json.dumps(memories)}
Return JSON keys:
risk_level (low|medium|high|unknown), recommendation (string),
reasons (array), historical_successes (array), historical_failures (array),
conflicts (array), checks_before_action (array).
Do not invent evidence. If memory is empty, say so. This is advisory only.
"""
    result = ask_json(
        "You are a safety-focused SRE Decision Guardian. Evaluate, never execute, production changes. Require human approval.",
        prompt
    )
    result["rule_warnings"] = warnings
    result["human_approval_required"] = True
    return result

def learning_agent(incident: dict, resolution: dict) -> str:
    postmortem = ask(
        "Write factual SRE post-mortems. Never fabricate missing details.",
        f"Incident: {json.dumps(incident)}\nVerified resolution data: {json.dumps(resolution)}\n"
        "Include symptoms, root cause, failed actions, successful actions, verification and lessons."
    )
    if resolution["verified"]:
        retain({**incident, **resolution}, postmortem)
    return postmortem
