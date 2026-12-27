# Security Model: Commercial and Email

Complements the platform [threat model](../../19-security/threat-model.md); adds commercial-specific threats.

## Authorization

| Concern | Control |
|---|---|
| Tenant APIs | Authenticated session → workspace membership → RBAC permission → entitlement gate (in that order) |
| New permissions | `billing:view/manage`, `usage:view`, `email:view/manage_providers/manage_templates/publish_templates/send_test`, `ai_email:use`; defaults: Owner all; Admin all except `billing:manage`; Editor templates; Viewer read ([authorization](../../03-saas-foundation/authorization.md)) |
| Platform APIs | Staff identity + MFA, role permissions `platform:plan:*`, `platform:feature:*`, `platform:quota:*`, `platform:usage:*`, `platform:entitlement:*`, `platform:payment:*`; four-eyes flows; reason mandatory; separate origin |
| Object-level | Every repository method requires `AccessContext`; composite FKs `(workspace_id, id)`; RLS on all tenant tables as backstop; foreign ids → 404 |

## Commercial-specific threats

| ID | Threat | Controls |
|---|---|---|
| C1 | Quota bypass by concurrency (double spend of last unit) | Atomic guarded `UPDATE`, reservations, unique idempotency keys ([quota model](../01-domain-model/quota-and-bucket-model.md)) |
| C2 | Quota bypass by retries/replays producing uncounted consumption or by client-supplied idempotency keys for others' resources | Keys derived server-side from resource ids; client keys namespaced by workspace + user |
| C3 | Entitlement bypass via stale cache/UI-only checks | Backend gate; revocation reads PG revision; Redis only caches |
| C4 | Privilege escalation to change plans/overrides | Platform-only endpoints, four-eyes, audit; tenants cannot call platform APIs (separate origin/session) |
| C5 | Free-plan farming (many workspaces) | Ownership limit (3), creation rate limits, email verification, anomaly view |
| C6 | Forged payment events / activation without payment | HMAC/API-key verification, timestamp window, unique ids, reconciliation by API, manual-mark-paid four-eyes |
| C7 | Overpayment/underpayment games to get upgrades | Exact-match activation only; partials accumulate; code is per invoice |
| C8 | Tampering with usage events | Append-only role, no UPDATE/DELETE grants, corrections as new rows, audit of correction actions |
| C9 | Downgrade over-limit abuse (keep paid resources) | Over-limit = read-only and blocked mutations; scheduled pauses |
| C10 | Information leakage about other plans/tenants | Plan discovery returns published public plans only; remedies contain tenant-visible plan keys |
| C11 | Plan edit retroactively harming/benefiting customers | Immutable published versions, pinned subscriptions, audited migrations |
| C12 | Abuse of AI generation for non-email purposes (prompt stuffing) | Category-bound prompts, `max_prompt_chars`, output schema, per-user rate limit, quotas |

## Data protection

| Data | Class | Handling |
|---|---|---|
| Provider credentials | Secret | Envelope encryption with workspace AAD; write-only; redacted logging; rotation |
| Webhook tokens/basic-auth secrets | Secret | Hashed token for lookup; secrets in secret store |
| Recipient addresses | Personal | Encrypted at rest; hash for lookup; retention-limited; masked UI |
| Email content | Customer content | Not stored by default (template version + variables hash); optional store with retention |
| Prompts/AI outputs | Customer content | Stored only in template versions (output); prompts not stored by default (hash + length), optional debug capture per workspace with TTL |
| Invoices/payments | Financial | Integer amounts, bank refs, masked account digits; access via `billing:view`; export audited |
| Usage events | Operational | No content; ids and quantities |

## Secrets abstraction

`SecretStore` interface ([ADR-032](../../24-decisions/adr/ADR-032-tenant-email-credential-storage.md)): `put/get/rotate/destroy`, versions, AAD context, audit of access; backed initially by DB-stored ciphertext under a file-mounted master key; replaceable by KMS/Vault. Master-key compromise and Blood AES-GCM availability are **[U]** (S3).

## Audit

Audited: plan/version/price/quota changes, overrides/grants, subscription transitions, payment assignments/refunds, ownership limit changes, provider config create/update/rotate/delete/test (no secrets), template publish/restore/delete, AI generation (metadata), quota enforcement events (aggregated), usage corrections. Audit stores actor, role, target, reason, request id, before/after hash; append-only.

## Rate limits

Per-workspace and per-user limits on: provider test/validate (10/h), test-send (10/h), AI calls (10/min/user), template preview (60/min), webhook endpoints (per IP/token), workspace creation, payment-code lookup.
