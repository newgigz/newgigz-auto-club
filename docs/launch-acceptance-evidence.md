# Launch acceptance evidence

All ten gates remain pending. This checklist defines proposed minimum evidence, not a certification or permission to deploy. The manifest evaluator checks structure and evidence presence only; a reviewer must verify the underlying results. Synthetic CI is useful regression evidence but cannot independently close a gate.

| Gate | Minimum acceptance evidence |
| --- | --- |
| schema_recovery | Private authoritative schema checksum, recovered isolated database identity, reviewed migration inventory, and successful restore and schema comparison. |
| database_security | Actual recovered-schema role, RLS, RPC, audit, expiry, failure recovery and concurrency results; managed authentication and storage isolation tests. |
| dealer_verification | Documented authoritative license verification method and evidence for each approved dealer, verified required documents, rejection and renewal workflow tests. A state resource directory alone is insufficient. |
| inventory_publication | Actual publication RPC tests for approved dealer, approved primary photo, trial capacity, concurrent requests, replacement and removal; public query excludes ineligible inventory. |
| subscription_entitlement | Actual database tests of six-calendar-month trial boundaries, 20 simultaneous listings, expiry visibility and replacement. Paid activation requires approved pricing, provider and verified payment workflow if offered at launch. |
| buyer_inquiry_privacy | Authorized end-to-end inquiry routing, consent records, role isolation, retention/deletion and abuse controls; no public access to private leads. |
| backup_restore | Private backup of approved release candidate, successful restore rehearsal, integrity comparison and documented recovery objectives. |
| browser_end_to_end | Real nonproduction service integration for signup, approval, inventory, public discovery and inquiry; negative authorization tests; desktop and mobile results. Mocked browser tests alone are insufficient. |
| accessibility | Automated and manual WCAG 2.1 AA evaluation of representative public, dealer and admin flows, including keyboard, screen reader, zoom, contrast and error feedback; unresolved failures recorded. |
| deployment_rollback | Reviewed migration and release plan, rollback rehearsal, monitoring, incident owner, explicit production approval and tested recovery path. |

## Evidence record
For each gate record the release commit, date in UTC, environment classification, test suite and version, expected and observed results, redacted evidence reference, reviewer and decision. Evidence containing private records, credentials or database backups must remain in authorized private storage. Public references should contain no sensitive data.

A gate must return to pending when a material change invalidates its evidence. Review dependencies together; for example, an expired trial must be excluded from the actual public inventory query, not merely labeled expired in the dealer dashboard. No launch date overrides these gates.

## Current blocking dependency
Recover the original isolated Codespace database or obtain an authorized schema-only export and reviewed reconstruction. Follow database-recovery-handoff.md. No production changes, paid services or automatic deployment are authorized by this checklist.
