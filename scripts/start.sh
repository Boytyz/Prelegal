#!/usr/bin/env bash
# Builds Prelegal and starts it in Docker (Mac and Linux).
# Usage: scripts/start.sh [port]   (the port defaults to 8000)
# Reads OPENROUTER_API_KEY, which the AI assistant needs, from the .env file.
set -euo pipefail
port="${1:-8000}"

docker build --tag prelegal "$(dirname "$0")/.."
docker rm --force prelegal > /dev/null # replaces a previous run, if any
docker run --detach --rm --name prelegal --env-file "$(dirname "$0")/../.env" \
  --publish "$port:8000" prelegal > /dev/null
echo "Prelegal is running at http://localhost:$port"
