import json
from groq import Groq
from app.config import GROQ_API_KEY, GROQ_MODEL
client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

def ask(system: str, prompt: str) -> str:
    if client is None:
        raise RuntimeError("Set GROQ_API_KEY in backend/.env")
    result = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role":"system","content":system},{"role":"user","content":prompt}],
        temperature=0.2
    )
    return result.choices[0].message.content or ""

def ask_json(system: str, prompt: str) -> dict:
    raw = ask(system + " Return only valid JSON, no markdown.", prompt)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        left, right = raw.find("{"), raw.rfind("}")
        if left >= 0 and right > left:
            return json.loads(raw[left:right+1])
        raise ValueError("LLM returned invalid JSON: " + raw[:300])
