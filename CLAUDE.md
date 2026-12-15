# Prelegal

A platform for drafting common legal agreements from the Common Paper templates. Work is tracked in
Jira (project `PL`): one branch and one pull request per ticket, named `feat/PL-<n>-<summary>`, with
commit messages that start with `PL-<n>:`.

## Architecture

One Docker container runs everything, at http://localhost:8000.

- `frontend/`: Next.js, built to static files in `frontend/out/` (`output: "export"`). There is no
  Next.js server in production, so nothing here may depend on one: no Server Actions, cookies,
  rewrites, or request-time rendering.
- `backend/`: a uv project with FastAPI (`app/main.py`). API routes live under `/api`; everything
  else is served from `frontend/out/`.
- Database: SQLite, in `app/database.py`. It is temporary: the file is deleted and recreated from
  `SCHEMA` each time the server starts.
- `templates/` and `catalog.json`: the legal agreement templates and their index. The frontend
  build reads `templates/Mutual-NDA.md`.
- `scripts/`: `start` and `stop`, as `.ps1` for Windows and `.sh` for Mac and Linux. They take an
  optional port.

## Commands

```bash
scripts/start.sh [port]        # or scripts\start.ps1 [-Port n]: build the image and run it
scripts/stop.sh                # or scripts\stop.ps1

cd frontend && npm run dev     # frontend alone, http://localhost:3000
cd frontend && npm test && npm run lint
cd backend && uv run uvicorn app.main:app --reload
cd backend && uv run pytest
```

## Things to know

- Read `frontend/AGENTS.md` before writing frontend code: this Next.js version differs from older
  ones, and its documentation is in `frontend/node_modules/next/dist/docs/`.
- Static export does not support `cacheComponents` or `partialPrefetching`; keep them off.
- Use `httpx2`, not `httpx`, for the FastAPI test client.
- LLM calls go through the `cerebras` skill in `.claude/skills/`. It expects `OPENROUTER_API_KEY` in
  `.env`, which is never committed.
- The Standard Terms of a template must be reproduced word for word, as Common Paper requires.
