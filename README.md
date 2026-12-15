# Prelegal

Platform for drafting common legal agreements.

## Status

🚧 **This project is in progress.** It is expected to be completed in one week, by December 21, 2026.

## What's here

- [`frontend/`](frontend/README.md): the web application, built with Next.js to static files. Its
  first feature is the Mutual NDA Creator: chat with an AI assistant, watch it fill in the
  agreement, and download it as a PDF.
- [`backend/`](backend/): the API, built with FastAPI. It runs the AI assistant, serves the built
  frontend, and keeps a temporary SQLite database that is recreated each time the server starts.
- [`scripts/`](scripts/): scripts to start and stop the application.
- [`templates/`](templates/): legal agreement templates from [Common Paper](https://commonpaper.com),
  under CC BY 4.0 (see [`templates/LICENSE.txt`](templates/LICENSE.txt)).
- [`catalog.json`](catalog.json): the name, description and file name of each template.

## Running the application

Requires [Docker](https://www.docker.com), and a `.env` file at the root of the repository with the
[OpenRouter](https://openrouter.ai) API key that the AI assistant uses. The assistant runs on a
free model, so the account needs no credits:

```
OPENROUTER_API_KEY=sk-or-...
```

The frontend and the backend run together in one container.

|       | Windows (PowerShell) | Mac and Linux      |
| ----- | -------------------- | ------------------ |
| Start | `scripts\start.ps1`  | `scripts/start.sh` |
| Stop  | `scripts\stop.ps1`   | `scripts/stop.sh`  |

Then open [http://localhost:8000](http://localhost:8000). To use another port, pass it to the start
script: `scripts\start.ps1 -Port 8010` or `scripts/start.sh 8010`.

Stopping the application discards its database.

## Developing

Each part can also be run on its own, without Docker:

```bash
# Frontend, with live reload, at http://localhost:3000 (requires Node.js)
cd frontend
npm install
npm run dev

# Backend, at http://localhost:8000 (requires uv)
cd backend
uv run --env-file ../.env uvicorn app.main:app --reload
```

The backend serves the frontend from `frontend/out/` when that directory exists; `npm run build`
creates it. The AI assistant only answers when the page is served by the backend, so use
http://localhost:8000 to try the chat.

```bash
cd frontend && npm test       # frontend tests
cd backend && uv run pytest   # backend tests
```
