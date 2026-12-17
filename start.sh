#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting Andaaz Se Backend on http://127.0.0.1:8001 ..."
cd "$ROOT_DIR/backend"
uv run uvicorn app.main:app --host 127.0.0.1 --port 8001 &
BACKEND_PID=$!

trap 'kill "$BACKEND_PID" 2>/dev/null || true' EXIT

echo "Starting Andaaz Se Frontend on http://localhost:3000 ..."
cd "$ROOT_DIR/frontend"
npm run dev
