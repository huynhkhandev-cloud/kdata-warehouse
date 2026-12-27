# Error Handling and Validation

Extends [API conventions](../13-backend/backend-architecture.md#api-surface-conventions) and the decision model in [quota enforcement](../26-saas-commercial/02-policies/quota-enforcement-policy.md#seven-decision-outcomes).

## Error taxonomy

| Class | Examples | HTTP | Retry? | Logged as |
|---|---|---|---|---|
| `validation` | malformed input, schema violation | 400/422 | no | info |
| `authentication` | no/expired session | 401 | after login | info |
| `authorization` | missing permission, cross-tenant | 403 (404 when existence must be hidden) | no | warn + audit for denials on sensitive actions |
| `business_rule` | invalid state transition, ownership limit | 409/422 | no | info |
| `entitlement` / `quota` | `feature_not_entitled`, `quota_exhausted`, `resource_limit_reached`, `subscription_inactive` | 403/402 | after plan/usage change | info, counted |
| `not_found` / `conflict` | missing resource, version conflict, idempotency mismatch | 404/409 | conflict: re-read | info |
| `rate_limited` | request rate dimension | 429 + `Retry-After` | yes | info |
| `infrastructure` | DB/Redis/provider failure | 503/502 | yes | error with context |
| `internal` | invariant violated, bug | 500 | no | error + alert |

Each module defines a typed `Error` (Blood style: `Error` for the package contract, variants naming conditions **[V]**) in its public contract. Functions declare failure through the language (`fails`) rather than sentinel returns **[V]**.

## Rules

1. Errors cross layers as **typed values**; infrastructure errors are translated to module errors at the adapter boundary (provider quirks never leak upward).
2. **Centralized mapping** in `shared/http` maps module errors to a single response shape (RFC 9457-style problem details, [R]): `type`, `title`, `status`, `code`, `detail`, `request_id`, optional `fields`, and for quota errors `dimension`, `limit`, `used`, `reset_at`, `upgrade_hint`.
3. No empty catch/ignore: every handled error is mapped, retried by policy, or recorded. A discarded error requires a comment naming why it is safe and a test.
4. **Never return success when asynchronous work has not succeeded.** `202 Accepted` means "durably queued"; the response carries a status resource. Email send: `accepted` (provider accepted) is distinct from `queued`/`delivered`.
5. No stack traces, SQL, secrets, provider raw payloads or internal ids in responses; details go to logs keyed by `request_id`.
6. Validation happens at **each boundary**: presentation (shape/format), application (business preconditions, authorization, entitlement), domain (invariants), database (constraints). The frontend validates for UX only (shared schemas), never as the control.
7. Errors in jobs: retriable vs permanent classification; permanent → dead letter with reason; a failing job never reports success to its caller.

## Validation placement

| Boundary | Validates | Implementation |
|---|---|---|
| Presentation | types, ranges, formats, size limits, unknown fields | slice `*_request_validator.blood` |
| Application | existence, state, authorization, entitlement, cross-field rules | use case |
| Domain | invariants of entities/value objects | constructors returning errors; no invalid object exists |
| Persistence | constraints | DB |
| Frontend | immediate feedback | schemas in `features/<x>/schemas/` mirroring API contract (generated from OpenAPI where possible **[R]**) |
