#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Deliberately reject remote hosts and production database names.
[[ "${PGHOST:-}" == "localhost" || "${PGHOST:-}" == "127.0.0.1" ]] || { echo "Local isolated host required" >&2; exit 2; }
[[ "${PGDATABASE:-}" == "newgigz_concurrency_test" || "${PGDATABASE:-}" == "recovery_test" ]] || { echo "Isolated database name required" >&2; exit 2; }
[[ -z "${PGSERVICE:-}" && -z "${PGHOSTADDR:-}" && -z "${PGOPTIONS:-}" ]] || { echo "Connection overrides prohibited" >&2; exit 2; }
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/schema-contract.sql
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/application-security.sql
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/rls-baseline.sql
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/dealer-isolation.sql
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/owner-mutation-isolation.sql
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/storage-baseline.sql
psql -X -v ON_ERROR_STOP=1 -f tests/recovery/subscription-crm-privileges.sql
echo "Minimum schema and security checks passed; functional tests still required."
