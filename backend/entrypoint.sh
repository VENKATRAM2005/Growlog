#!/bin/sh
set -e

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_ROOT"
export PYTHONPATH="$PROJECT_ROOT${PYTHONPATH:+:$PYTHONPATH}"

echo "Running database migrations..."
python -m alembic -c backend/alembic.ini upgrade head

echo "Starting Growlog..."
exec uvicorn backend.main:app --host 0.0.0.0 --port "${PORT:-8000}"
