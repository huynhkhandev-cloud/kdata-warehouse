# Email Routing and Fallback

[ADR-034](../../24-decisions/adr/ADR-034-email-delivery-idempotency-and-fallback.md). Goal: choose the right provider, survive provider failure, and **never send the same email twice by accident or silently exceed provider/tenant quotas**.

## Routing inputs

1. Workspace default provider connection (always exists; initially the platform default).
2. Category rule: `email_routing_rule(category → [connection_1, connection_2…])` when `email.routing:custom_enabled`.
3. Connection `status = active`, `health ≠ down`, sender identity verified.
4. Provider-level limits: per-connection rate limiter (token bucket from `config.max_per_second`, `max_per_day`), provider-specific caps (e.g. Postmark 10 MB).
5. Entitlements: connection type allowed, `email.routing:fallback_enabled`.

Selection = first eligible connection in rule order, else default. Result stored on the delivery (`routing_decision` JSON: candidates, chosen, reasons) for audit.

## Provider health

`health` is derived from a sliding window (last 20 attempts / 10 min): consecutive `auth` failures → `error`; ≥ 50% transient failures → `degraded`; circuit breaker opens at `down` (no sends for cool-down 60 s, then half-open probe). Health is per connection, never global; one tenant's failing provider never affects others. The platform default provider has global health visible to operators.

## Idempotency model

- One **logical delivery** = one `email_delivery` row with `idempotency_key` supplied by the caller (`UNIQUE(workspace_id, idempotency_key)`), e.g. `invitation:{invitation_id}`, `invoice:{invoice_id}:issued`. Duplicate `send` calls return the existing delivery.
- One **quota reservation** per logical delivery (key `email:{delivery_id}`), reused across attempts and fallbacks.
- **Attempts** (`email_delivery_attempt`) record each provider call: connection, outcome type, class, provider id, timestamps. At most one attempt may be `in_flight` per delivery (row lock / `state` guard).
- Retries of the same attempt are only allowed when the previous attempt's outcome is definitively not accepted.

## Outcome → action table

| Outcome of attempt | Retry same provider | Fallback to next provider | Reservation |
|---|---|---|---|
| `NotSent` (connect/DNS/TLS before request body sent) | ✔ with backoff | ✔ (provably nothing accepted) | keep |
| `Rejected{rate_limited}` | ✔ after `retry_after` | ✘ by default; ✔ if policy `fallback_on_rate_limit` and provider confirmed non-acceptance (4xx explicit) | keep |
| `Rejected{auth|config}` | ✘ (mark connection error) | ✔ (definitive rejection) | keep |
| `Rejected{validation}` | ✘ | ✘ (same message would fail; mark failed) | release |
| `Rejected{recipient}` | ✘ | ✘ (recipient problem) → suppression | release |
| `Rejected{transient}` with definitive 4xx-style reply (e.g. SMTP 4xx *before* DATA end acceptance) | ✔ | ✔ if retries exhausted | keep |
| `Uncertain` (timeout/reset after send, 5xx) | **Lookup first** if adapter supports it (Postmark message search **[U]**); else per category policy | **✘ by default** | mark `uncertain`; resolve per [accounting rules](../02-policies/usage-accounting-rules.md) |
| `Accepted` | – | – | commit |

## Fallback policy (`fallback_policy` on routing rule/category)

| Policy | Meaning | Allowed when |
|---|---|---|
| `none` | Never fall back | default |
| `safe_only` | Fall back only on provably-not-accepted outcomes (`NotSent`, definitive `Rejected{auth|config}`) | recommended default when fallback enabled |
| `allow_duplicate_risk` | May also fall back after `Uncertain` after waiting `uncertain_wait` (default 10 min) with no provider event confirming acceptance | Only for categories explicitly flagged `duplicate_tolerant` (e.g. pipeline digests) by an admin who accepts the documented risk; never for `invoice`, `password_reset`, invitations |

This is the "documented delivery policy" that may accept duplicate risk; it is off by default and recorded in the audit log when enabled.

## Quota interaction

Fallback does **not** double-consume: the reservation is per logical delivery. Provider-specific limits (daily caps, Postmark approval limits) are checked per connection before attempting; if the fallback provider is rate/limit-blocked the delivery waits (`retry_scheduled`) or fails per policy, never overrides limits. Fallback to the **platform default** provider from a tenant connection is allowed only if the tenant's plan permits platform default use for that category and is subject to the same workspace bucket (still one unit).

## Retry schedule

Exponential backoff with jitter: 30 s, 2 min, 10 min, 1 h, 4 h; max attempts 6 or max age 24 h (category-specific, e.g. verification emails 1 h). After exhaustion: `failed` (reservation released if never accepted), event `email.delivery.failed`, optional notification for protected categories. Dead-letter only for processing errors, not provider rejections.

## Concurrency safety

Delivery claim uses `FOR UPDATE SKIP LOCKED` with lease (`lease_owner`, `lease_expires_at`); a crashed worker's lease expires and recovery re-evaluates the last attempt: if an attempt is `in_flight` with unknown result it is converted to `Uncertain` and handled by the table above. This is the restart-recovery path (acceptance #21; [failure recovery](../07-technical-design/failure-recovery.md)).

## Admin-visible

Routing decision, attempts, health, circuit state, manual "retry" (blocked while `uncertain` unless operator confirms duplicate risk).
