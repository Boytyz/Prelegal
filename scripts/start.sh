#!/usr/bin/env bash
# Builds Prelegal and starts it in Docker (Mac and Linux).
# Usage: scripts/start.sh [port]   (the port defaults to 8000)
set -euo pipefail
port="${1:-8000}"

docker build --tag prelegal "$(dirname "$0")/.."
docker rm --force prelegal > /dev/null # replaces a previous run, if any
docker run --detach --rm --name prelegal --publish "$port:8000" prelegal > /dev/null
echo "Prelegal is running at http://localhost:$port"
