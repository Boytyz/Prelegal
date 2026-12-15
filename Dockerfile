# Builds the frontend to static files, then runs the backend, which serves them.

FROM node:24-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The build reads the Mutual NDA Standard Terms from ../templates.
COPY templates/ /app/templates/
RUN npm run build

FROM python:3.15-slim
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /bin/uv
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock ./
# Compiling to bytecode in the image keeps the startup of the server short.
RUN uv sync --frozen --no-dev --compile-bytecode
COPY backend/app/ ./app/
COPY --from=frontend /app/frontend/out /app/frontend/out
EXPOSE 8000
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
