# 10-slide hackathon presentation
1. Hindsight On-Call – title and team.
2. Problem – recurring production incidents and scattered post-mortems.
3. Gap – a previous fix can fail under different system conditions.
4. Solution – incident analysis grounded in long-term experience and telemetry.
5. Architecture – Prometheus -> Alertmanager -> FastAPI -> Groq + Hindsight -> Guardian -> React.
6. Hindsight – demonstrate Retain, Recall and Reflect.
7. Innovation – context-aware Decision Guardian and contradictory outcomes.
8. Demo – payment API 503, historical cases, action evaluation, verified resolution.
9. Technical implementation – FastAPI, SQLite, Groq, Hindsight, Prometheus and tests.
10. Impact – preserve operational knowledge and reduce repeated investigation. Use measured results only.

## 5-minute demo
Seed three synthetic incidents. Investigate a payment API 503 with DB CPU 95% and pool usage 98%. Show memories. Ask Guardian to review "increase connection pool to 200". Resolve with verified root cause. Investigate another similar incident to show retained memory. Trigger Prometheus demo alert if time permits.
