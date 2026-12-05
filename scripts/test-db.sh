#!/usr/bin/env bash
# Runs the integration test against a throwaway local PostgreSQL (needs the server binaries).
set -euo pipefail
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; DIR=$(mktemp -d); chmod 777 "$DIR"
run() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
run "$BIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
run "$BIN/pg_ctl" -D "$DIR/data" -o "-p 54329 -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
trap 'run "$BIN/pg_ctl" -D "$DIR/data" -w stop >/dev/null; rm -rf "$DIR"' EXIT
export TEST_DATABASE_URL="postgresql://postgres@/postgres?host=$DIR&port=54329"
psql "$TEST_DATABASE_URL" -q -v ON_ERROR_STOP=1 -f database/schema.sql
psql "$TEST_DATABASE_URL" -q -v ON_ERROR_STOP=1 -f database/schema.sql 2>/dev/null
npx --no-install tsx --test tests/api.itest.ts 2>/dev/null || tsx --test tests/api.itest.ts
