#!/usr/bin/env bash
# Stops Prelegal (Mac and Linux). Its temporary database goes with the container.
set -euo pipefail

docker stop prelegal > /dev/null
echo "Prelegal is stopped."
