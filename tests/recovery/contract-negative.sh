#!/usr/bin/env bash
set -euo pipefail
# Only run in the disposable recovery CI database.
if [[ "${PGDATABASE:-}" != recovery_test || "${PGHOST:-}" != localhost ]]; then
  echo 'Refusing to run outside recovery CI database' >&2; exit 1
fi
log=$(mktemp)
trap 'rm -f "$log"' EXIT
if psql -X -v ON_ERROR_STOP=1 -f tests/recovery/schema-contract.sql >"$log" 2>&1; then
  echo 'FAIL: empty database unexpectedly passed application contract' >&2; exit 1
fi
if ! grep -q 'Recovery incomplete: missing relations' "$log"; then
  cat "$log" >&2; echo 'FAIL: unexpected contract failure' >&2; exit 1
fi
echo 'PASS: incomplete database rejected by application contract'
