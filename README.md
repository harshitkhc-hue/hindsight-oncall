# Hindsight On-Call

Hackathon MVP: FastAPI + Groq + Hindsight + SQLite + Prometheus/Alertmanager + React.

## Requirements
Python 3.11+, Node.js 20+, Docker Desktop, Groq API key.
Hindsight needs at least 4 GB RAM (8 GB recommended). On a 4 GB laptop, run Hindsight first and keep monitoring optional.

## Setup (Windows PowerShell)
1. Copy `backend/.env.example` to `backend/.env`; set `GROQ_API_KEY` for the application and `HINDSIGHT_API_LLM_API_KEY` for Hindsight.
2. From project root run `docker compose --profile memory up -d hindsight`.
3. Backend:
   ```
   cd backend
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
4. In another terminal:
   ```
   cd backend
   .venv\Scripts\activate
   python seed_memory.py
   ```
5. Frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```
6. Optional monitoring:
   ```
   docker compose --profile monitoring up -d prometheus alertmanager
   ```

URLs:
- React: http://localhost:5173
- FastAPI docs: http://localhost:8000/docs
- Hindsight API: http://localhost:8888
- Hindsight UI: http://localhost:9999
- Prometheus: http://localhost:9090
- Alertmanager: http://localhost:9093

## Demo
Seed sample incidents, investigate a payment 503 incident with DB CPU 95% and pool usage 98%, evaluate "Increase connection pool to 200", resolve with verified outcome, then investigate a similar incident again. Trigger demo alert from the dashboard to test Prometheus -> Alertmanager -> FastAPI.

## Important
Hindsight's own LLM is separate from the app's Groq LLM. The Compose config uses Groq for Hindsight. Hindsight docs say its Groq free tier may be insufficient for Retain (one Retain can require about 64k tokens); use a suitable paid tier or configure another supported provider. The app is decision support only and does not execute production actions. Demo metrics are synthetic.
