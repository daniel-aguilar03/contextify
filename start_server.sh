#!/bin/sh
cd "$(dirname "$0")" || exit 1
exec python -m uvicorn src.api.server:app --host 127.0.0.1 --port 8000
