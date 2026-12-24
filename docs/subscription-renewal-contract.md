# Subscription renewal contract (proposed; not deployed)

- The six-calendar-month trial starts at dealership approval; no automatic paid conversion.
- Paid plan prices, currency, term, listing limits and provider must be approved before checkout is enabled.
- Checkout must be created server-side for an authenticated authorized dealership owner. Record an immutable order reference and explicit consent to the price and term. Do not collect card data in the application.
- A browser redirect or client-supplied payment status must never activate an entitlement.
- Verify provider webhook signatures against the raw request body, then verify payment status, merchant account, order reference, amount and currency using trusted provider data.
- Process provider event IDs and payment IDs with database uniqueness and transactional idempotency. Lock the order and dealership subscription, validate state, record payment and subscription history, and commit together. Retry must not extend the term twice.
- Expired, cancelled, failed, disputed or refunded payments require an explicit reviewed policy; do not silently grant access.
- Preserve unused trial time by default pending business approval of conversion rules. Do not implement automatic renewal until separate explicit consent and cancellation controls exist.
- Keep secrets and payment data out of public Git and logs. No production provider calls or charges during recovery.
- Publication eligibility remains enforced by database guards. Expiration of existing public listings requires a separate verified enforcement path.
- Before release: test forged signatures, mismatched amount/currency/account, replay, concurrent delivery, rollback/retry, expired orders, cross-dealer access and audit persistence in isolated test infrastructure.
