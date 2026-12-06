#!/usr/bin/env bash
# Applies every migration to a disposable PostgreSQL 17 container, then checks append-only history and row security.
# Usage: db/tests/run.sh        (needs Docker; nothing touches AWS)
set -euo pipefail
cd "$(dirname "$0")/../.."
NAME="calib-db-test-$$"
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=test -e POSTGRES_DB=calibration postgres:17 >/dev/null
trap 'docker stop "$NAME" >/dev/null' EXIT
for _ in $(seq 1 60); do docker exec "$NAME" pg_isready -U postgres -d calibration >/dev/null 2>&1 && break; sleep 1; done
sleep 1
sql() { docker exec -i "$NAME" psql -v ON_ERROR_STOP=1 -U postgres -d calibration -q "$@"; }

sql -c "create role app_rw login password 'test'"   # the migrate function does this from Secrets Manager
for f in db/migrations/V*.sql; do
  echo "apply $(basename "$f")"
  sql --single-transaction < "$f"
done
sql < db/tests/assertions.sql
echo "database tests passed"
