"""The Prelegal API, which also serves the built frontend."""

from contextlib import asynccontextmanager, closing
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.chat import ChatReply, ChatRequest, reply_to
from app.database import connect, reset_database

FRONTEND_DIR = Path(__file__).parents[2] / "frontend" / "out"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Starts every run of the server with a fresh database."""
    reset_database()
    yield


app = FastAPI(title="Prelegal", lifespan=lifespan)


@app.get("/api/health")
def health() -> dict[str, str | int]:
    """Reports that the API is up and that the database answers."""
    with closing(connect()) as connection:
        (users,) = connection.execute("SELECT COUNT(*) FROM users").fetchone()
    return {"status": "ok", "users": users}


@app.post("/api/chat")
def chat(request: ChatRequest) -> ChatReply:
    """Continues the conversation that fills in the Mutual NDA."""
    return reply_to(request)


# Mounted last, so it only receives the requests that no API route matched.
# The directory exists once the frontend has been built (`npm run build`).
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
