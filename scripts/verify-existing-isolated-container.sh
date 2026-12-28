#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Operator runs this inside the original authorized Codespace only.
[[ "${1:-}" == "--confirm-isolated-synthetic-database" && "$#" -eq 1 ]] || { echo "Explicit isolated synthetic database confirmation required" >&2; exit 2; }
container=newgigz-postgres-test
database=newgigz_concurrency_test
[[ "$(docker inspect --type container --format '{{.State.Running}}' "$container")" == true ]] || { echo "Existing test container must be running" >&2; exit 2; }
[[ "$(docker inspect --type container --format '{{len .HostConfig.PortBindings}}' "$container")" == 0 ]] || { echo "Unexpected exposed ports" >&2; exit 2; }
[[ "$(docker inspect --type container --format '{{.HostConfig.NetworkMode}}' "$container")" == newgigz-test-network ]] || { echo "Unexpected container network" >&2; exit 2; }
[[ "$(docker network inspect --format '{{.Internal}}' newgigz-test-network)" == true ]] || { echo "Expected internal network" >&2; exit 2; }
run_sql() {
  docker exec -i "$container" env -u PGSERVICE -u PGHOSTADDR -u PGOPTIONS psql -X -h /var/run/postgresql -U postgres -d "$database" -v ON_ERROR_STOP=1 "$@"
}
[[ "$(run_sql -Atc 'SELECT current_database()')" == "$database" ]] || { echo "Unexpected database identity" >&2; exit 2; }
# Require the historical synthetic users and no additional authentication users.
[[ "$(run_sql -Atc "SELECT count(*)=4 AND count(*) FILTER (WHERE id IN ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333','44444444-4444-4444-8444-444444444444'))=4 FROM auth.users")" == t ]] || { echo "Synthetic user baseline not confirmed; stop for manual review" >&2; exit 2; }
for test in schema-contract application-security rls-baseline dealer-isolation owner-mutation-isolation storage-baseline subscription-crm-privileges; do
  printf 'Running isolated check: %s\n' "$test"
  run_sql < "tests/recovery/$test.sql"
done
echo "Minimum recovered database checks passed; functional and managed-service acceptance remain required."
