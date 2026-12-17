# Architecture notes

- SQLite is the operational source of truth for incidents and action reviews.
- Hindsight is the long-term experiential memory layer.
- Groq application model runs Investigator, Guardian and Learning workflows.
- Hindsight uses its own configured LLM for memory extraction, consolidation and Reflect.
- Prometheus scrapes FastAPI `/metrics`; alert rules notify Alertmanager; Alertmanager calls `/api/alerts/webhook`.
- The demo Gauge is synthetic. Replace it with actual app/exporter metrics for a real deployment.
- Guardian is advisory only. Never execute production changes from an unreviewed LLM response.
- Production hardening: webhook authentication, TLS, authorization, rate limits, durable jobs, retries, log redaction and PostgreSQL.
