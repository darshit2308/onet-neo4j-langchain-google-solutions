# CareerForge AI

CareerForge AI is now structured as a full-stack application around the existing LangGraph + Neo4j career-transition engine. The Python AI core in [`/src`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/src) remains untouched; the new code adds a FastAPI backend, a Next.js frontend, auth, history persistence, resume uploads, and local Docker orchestration.

## What Was Added

- [`/backend`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/backend): FastAPI API with JWT auth, Google OAuth flow, MongoDB persistence, Redis-backed sessions/cache, S3/R2 resume storage, and the LangGraph SSE bridge.
- [`/frontend`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/frontend): Next.js 14 App Router client with ChatGPT-style UX, live agent progress, roadmap cards, auth pages, settings, and Zustand state.
- [`/docker-compose.yml`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/docker-compose.yml): local orchestration for frontend, backend, and Redis.
- [`/.env.example`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/.env.example): consolidated environment template.

## Repository Layout

```text
careerforge-ai/
├── backend/          # FastAPI shell around the existing AI core
├── frontend/         # Next.js 14 app router client
├── src/              # Existing LangGraph / Neo4j / retrieval code (untouched)
├── config/           # Existing prompts/configuration (untouched)
├── data/             # Existing data assets (untouched)
├── docker-compose.yml
└── .env.example
```

## Backend Overview

- `backend/main.py` boots the FastAPI app, CORS, and service lifecycle.
- `backend/pipeline/runner.py` imports `src.agent2.orchestrator.carrer_forge_app`, builds the initial graph state, emits live node start/done events, and streams fallback tokens from the final response when the existing core does not expose token streaming directly.
- `backend/services/chat_service.py` handles:
  - conversation creation and auto-titling
  - in-memory SSE jobs keyed by `message_id`
  - Redis semantic caching and cached replay
  - assistant message persistence back into MongoDB
- `backend/api/*` exposes:
  - `/api/v1/auth/*`
  - `/api/v1/chat/*`
  - `/api/v1/history/*`
  - `/api/v1/resume/*`
  - `/api/v1/user/*`

## Frontend Overview

- Next.js 14 App Router with route groups:
  - `/login`
  - `/signup`
  - `/chat`
  - `/chat/[id]`
  - `/settings`
- Zustand store in [`frontend/src/store/chatStore.ts`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/frontend/src/store/chatStore.ts) manages auth state, conversations, streaming text, agent progress, resume selection, and optimistic chat updates.
- The UI reproduces the ChatGPT dark-shell pattern while adding:
  - a live right-side agent activity panel
  - roadmap card rendering for structured assistant output
  - mobile progress bar fallback
  - resume upload / saved resume chips

## Local Development

### 1. Create environment variables

```bash
cp .env.example .env
```

Populate the existing AI-core keys first: `GOOGLE_API_KEY`, Neo4j credentials, Tavily, YouTube, and LangSmith.

### 2. Backend

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend expects the API at `http://localhost:8000/api/v1`.

### 4. Docker Compose

```bash
docker compose up --build
```

This starts:

- Frontend at `http://localhost:3000`
- Backend at `http://localhost:8000`
- Redis at `redis://localhost:6379`

MongoDB remains Atlas-hosted and should be configured through `.env`.

## Testing

### Backend

```bash
pytest backend/tests
```

The backend tests use `httpx.AsyncClient`, an in-memory Redis fallback, and `mongomock`.

### Frontend

```bash
cd frontend
npm test
```

## Deployment Notes

- Backend Docker build uses the repository root as context so the untouched `src/`, `config/`, and `data/` directories are available in the container.
- Frontend Docker image runs the Next.js dev server locally; for production deployment you should switch to a build + `next start` stage.
- The bridge is intentionally additive: no modifications were made to `src/agent2/nodes.py`, `src/agent2/orchestrator.py`, `src/agent2/state.py`, or `config/prompts_v2.yaml`.

## Important Constraint

The existing AI/ML pipeline is treated as a protected core. If you change anything under [`/src`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/src) or [`/config`](/Users/chiranshu/Desktop/WebDevelopment/Projects/onet-neo4j-langchain-poc/config) you are changing the brain, not the shell.
