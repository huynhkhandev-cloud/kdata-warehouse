# Tenant Isolation Tests (Commercial and Email)

Extends the platform isolation suite ([testing strategy](../../20-testing/testing-strategy.md#security-tests)).

## Fixtures

Tenants T1, T2; workspaces W1 (T1), W2 (T2), W3 (T1); users U1 (owner W1), U2 (owner W2), U3 (member W1 and W3); each workspace has: Postmark connection, Cloudflare connection, SMTP connection, templates, deliveries, buckets, invoices, overrides.

## Matrix (every case must fail closed with 404/403, and never leak existence)

| Resource | Attempts from U1 against W2 resources |
|---|---|
| Provider connections | GET/PATCH/DELETE/test/validate/rotate by id; list endpoints; routing rules referencing W2 connection id from W1 (composite FK + API check) |
| Credentials | Any endpoint returning secrets (none must exist); decrypt via crafted `secret_ref` of W2 in a W1 connection (AAD mismatch → decrypt failure) |
| Sender identities | Reading, selecting a W2 identity as W1 default |
| Templates & versions | CRUD, preview, bind default, AI rewrite on W2 template id |
| Deliveries/events/analytics | List/get by id; search by recipient hash; export |
| Suppression lists | Read/modify |
| Webhooks | Postmark event for W2's token delivered to W1's URL → rejected; payload referencing W2 message id with W1 token → ignored |
| Usage/buckets/entitlements | summary/history/effective for W2; `entitlements/check` with W2 workspace id |
| Subscription/invoices/payments | Read, pay, QR, receipts |
| Quota enforcement events | Read |
| Plan override explain | Tenant cannot call platform APIs (separate session/origin) |
| Workspace headers | `X-Workspace: W2` with U1 session → rejected |
| Cache | Entitlement cache key poisoning (same key suffix across tenants) |
| Queue messages | Message with W1 tenant context but W2 `delivery_id` → worker derives context from the delivery row, rejects mismatch |
| Files | Receipts/exports of other workspace |

## Cross-checks inside the same tenant

U3 (member W1+W3): ownership counts unaffected by membership; permission differences between workspaces respected; a W3 Admin cannot read W1 secrets metadata.

## Database-level

With the app DB role: attempt queries without `app.tenant_id` set → RLS returns 0 rows; attempt to insert row with mismatched `tenant_id/workspace_id` pair → composite FK failure; migrations role not usable by app.

## Credential hygiene tests

Canary secrets in every provider type → grep API responses, logs, error messages, audit rows, metrics labels, traces, DB columns other than the ciphertext column → none found. Copy ciphertext of W1's secret into W2's row → decrypt fails.

## Automation

Generated from the API route table: for every workspace-scoped route, run the "foreign id" and "foreign header" variants automatically; a route without isolation test registration fails CI.
