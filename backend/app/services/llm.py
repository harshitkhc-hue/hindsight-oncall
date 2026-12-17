
import json
from groq import Groq

from app.config import GROQ_API_KEY, GROQ_MODEL

client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None


def ask(system: str, prompt: str) -> str:
    if client is None:
        raise RuntimeError("Set GROQ_API_KEY in backend/.env")

    result = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": prompt}
        ],
        temperature=0.2
    )

    return result.choices[0].message.content or ""


def ask_json(system: str, prompt: str) -> dict:
    if client is None:
        raise RuntimeError("Set GROQ_API_KEY in backend/.env")

    result = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {
                "role": "system",
                "content": system + " Return only a valid JSON object. Do not include markdown."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0,
        response_format={"type": "json_object"}
    )

    raw = result.choices[0].message.content or ""

    try:
        data = json.loads(raw)

        if not isinstance(data, dict):
            raise ValueError("LLM response must be a JSON object")

        return data

    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Groq returned invalid JSON: {raw[:500]}"
        ) from exc
