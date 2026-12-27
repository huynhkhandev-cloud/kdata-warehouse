# Email Security and Observability

## Credential handling ([ADR-032](../../24-decisions/adr/ADR-032-tenant-email-credential-storage.md))

| Requirement | Design |
|---|---|
| Encrypted at rest | `secrets.secret_version.ciphertext` using envelope encryption: per-secret data key encrypted by a master key; **AAD includes `workspace_id`, `secret_id`, `version`** so ciphertext cannot be moved across tenants. Algorithm availability (AES-GCM) pending spike S3 **[U]** |
| Abstraction | Email code depends on `SecretStore { put(ctx, purpose, fields) → SecretRef; get(ctx, ref) → SecretValue (in-memory, zeroized); rotate; destroy }`. Storage can change (DB → KMS/Vault) without touching email logic |
| Masked in UI | API returns `{configured: true, last4: "…c7f2", updated_at}` only; secret fields in forms are write-only |
| Never plaintext after submission | No GET returns secret material; no export; no support-tool view |
| Never logged | `SecretString` type with redacting `Debug/Display`; HTTP client logging strips `Authorization`, `X-Postmark-*` headers and URL userinfo; canary-secret tests grep logs/errors ([security tests](../../20-testing/testing-strategy.md#security-tests)) |
| Not in exceptions | Adapters map raw errors into `ErrorClass` + sanitized message; provider bodies are truncated and scrubbed of echoed tokens |
| Access | Only the delivery worker and the test/validate use cases call `SecretStore.get`, with an `AccessContext` whose workspace matches the secret's; decrypt events logged (metadata only) |
| Rotation | See [configuration](tenant-provider-configuration.md#credential-rotation) |
| Frontend | No credentials in config, localStorage or URLs; forms post over TLS once |
| Documentation | Examples use obviously fake placeholders (`<token>`), never realistic tokens |

## Authorization

Permissions: `email:view` (logs, analytics), `email:manage_providers`, `email:manage_templates`, `email:send_test`, `email:view_secrets_metadata`. Default roles: Workspace Owner/Admin hold manage permissions; Editor holds `manage_templates`; Viewer `read`. Tenant isolation tests cover every endpoint ([isolation tests](../08-testing/tenant-isolation-tests.md)).

## Webhook endpoints

`/v1/webhooks/email/{provider}/{token}`: per-connection random token (256-bit), provider-specific auth (Postmark: Basic + IP allow-list as documented **[V]**; generic HTTP: HMAC), body size limits, strict parsing, rate limits, workspace resolved only from the token; unknown token → 404 without detail; token rotation supported.

## Abuse and spam controls

Per-workspace send rate caps, per-recipient frequency caps, recipient/domain deny lists, mandatory `reply_to`/sender verification, complaint-rate monitor (auto-pause connection above threshold and alert), no open relay (recipient must come from platform-validated contexts, not free-form bulk API in v1), test-send restricted, attachment type allow-list, header injection checks. Marketing/bulk mail is out of scope (transactional only).

## Observability (tenant-facing)

| Metric | Source |
|---|---|
| Total / accepted / failed / pending / bounced / suppressed / complained | `email_delivery` + events |
| Delivered (confirmed) | events where supported; otherwise shown as "not available for this provider" |
| Provider errors by class | attempts |
| By provider, category, template, day/hour | aggregate rollups (`email_stats_rollup`, hourly, rebuildable) |
| Search/filter | recipient hash match (exact address entered by user is hashed for lookup), state, category, template, provider, date range, message id |
| History | paginated list with attempt timeline |

Entitlement `email.analytics:level`: `basic` (counts, 30-day window) vs `advanced` (breakdowns, retention extended, export).

## Observability (operator-facing)

Metrics: queue depth/age (`email` queue), send latency per provider, outcome mix, circuit-breaker state, reservation `uncertain` count, webhook failures, suppression growth, per-workspace anomalies (spikes). Alerts: platform provider failing, uncertain backlog, complaint rate, DLQ growth. Logs carry `workspace_id`, `delivery_id`, `provider`, `trace_id` — never recipient plaintext beyond masked form.

## Retention and privacy

See [lifecycle retention](email-delivery-lifecycle.md#retention). Recipient addresses are personal data; tenants are controllers, the platform a processor **[U]** pending legal review; deletion API purges by address hash.

## Threats specific to this module (additions to the [threat model](../../19-security/threat-model.md))

| ID | Threat | Control |
|---|---|---|
| E1 | Tenant reads other tenant's credentials/templates/logs | Workspace-bound keys + AAD; composite FKs; isolation tests |
| E2 | SSRF via SMTP host / generic HTTP URL | Destination policy, DNS pinning, port allow-list |
| E3 | Spam relay via test-send/API | Test-send to acting user only; sending only from registered use cases |
| E4 | Template injection / stored XSS in preview | Logic-less engine, sanitizer, sandboxed iframe, CSP |
| E5 | Forged provider webhooks | Per-connection token + provider auth; reducer ignores unknown ids |
| E6 | Credential leak through logs/errors | Redaction types, canary tests |
| E7 | AI prompt injection producing malicious HTML | Structured output, sanitizer, draft-only |
| E8 | Quota bypass through fallback/retry | One reservation per logical delivery |
