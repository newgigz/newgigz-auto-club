#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Separate acceptance stages because pending and approved fixtures are incompatible.
[[ "${PGHOST:-}" == localhost || "${PGHOST:-}" == 127.0.0.1 ]] || { echo 'Local isolated host required' >&2; exit 2; }
[[ "${PGDATABASE:-}" == newgigz_concurrency_test || "${PGDATABASE:-}" == recovery_test ]] || { echo 'Isolated database required' >&2; exit 2; }
[[ -z "${PGSERVICE:-}" && -z "${PGHOSTADDR:-}" && -z "${PGOPTIONS:-}" ]] || { echo 'Connection overrides prohibited' >&2; exit 2; }
case "${1:-}" in
 inspection) files=(publication-guard-inspection.sql);;
 pending-trial) files=(trial-entitlement.sql);;
 approved-capacity) files=(publication-capacity-acceptance.sql);;
 *) echo 'Usage: verify-publication-acceptance.sh {inspection|pending-trial|approved-capacity}' >&2; exit 2;;
esac
for file in "${files[@]}"; do
 psql -X -v ON_ERROR_STOP=1 -f "tests/recovery/$file"
done
echo "Completed selected isolated stage: $1. Other stages and actual concurrency remain separate."
