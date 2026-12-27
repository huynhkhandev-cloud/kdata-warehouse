# Email Delivery Lifecycle

**Provider acceptance is not delivery.** The model keeps them separate so analytics and billing are honest.

## States of `email_delivery`

```mermaid
stateDiagram-v2
  [*] --> queued: created + reserved
  queued --> sending: claimed by worker (lease)
  sending --> accepted: provider accepted
  sending --> retry_scheduled: transient / not accepted
  retry_scheduled --> sending
  sending --> uncertain: ambiguous outcome
  uncertain --> accepted: provider evidence of acceptance
  uncertain --> failed: evidence of non-acceptance / policy
  sending --> failed: permanent rejection / attempts exhausted
  sending --> suppressed: recipient suppressed (local or provider)
  accepted --> delivered: provider event (where supported)
  accepted --> bounced: bounce event
  accepted --> complained: spam complaint event
  queued --> cancelled: cancelled by user/system
  delivered --> [*]
  bounced --> [*]
  failed --> [*]
  suppressed --> [*]
```

`accepted` is terminal for providers without events (Cloudflare until verified, SMTP, generic HTTP unless configured); the UI labels such deliveries **"Accepted by provider (delivery not confirmed)"**.

## Tables

- `email_delivery`: `id`, `workspace_id`, `idempotency_key`, `category`, `template_id/version_id`, `locale`, `recipient_hash` + `recipient_enc` (see retention), `subject_snapshot` (policy), `state`, `connection_id` (final), `provider_message_id`, `reservation_id`, `lease_*`, `attempt_count`, `next_attempt_at`, `accepted_at`, `final_at`, `error_class`, `trace_id`.
- `email_delivery_attempt`: `delivery_id`, `n`, `connection_id`, `started_at`, `ended_at`, `outcome`, `error_class`, `provider_code`, `provider_message_id`, `http_status/smtp_reply` (sanitized).
- `email_delivery_event`: `delivery_id`, `type` (`accepted`, `delivered`, `bounced_hard`, `bounced_soft`, `complained`, `opened`, `clicked`, `suppressed`, `failed`), `occurred_at`, `provider_event_id` (`UNIQUE(delivery_id, provider_event_id)`), `raw_ref` (minimal sanitized payload).

State changes are derived from events by a single reducer with a **precedence order** so out-of-order events are safe (e.g. `bounced` after `delivered` is allowed for async bounces; `delivered` never overrides `bounced`).

## Event ingestion

Provider webhooks → `/v1/webhooks/email/{provider}/{token}` → verify → persist raw (small) → outbox → reducer (idempotent by `provider_event_id`). Polling adapters use `poll_events` on a schedule. Events arriving for unknown message ids are stored in `email_orphan_event` for 7 days (race with acceptance commit).

## Suppression

`email_suppression(workspace_id, address_hash, reason, source_event, created_at, expires_at?)`: hard bounces, complaints, provider-reported inactive recipients, manual. Checked before queueing (fast fail, no quota use). Per-workspace; the platform keeps a separate global list for abuse.

## Metering link

`accepted` ⇒ reservation committed + `usage_event(email.submit)`. `failed/suppressed/cancelled` before acceptance ⇒ reservation released. `delivered/bounced` do not change usage.

## Cancellation

Queued deliveries may be cancelled (e.g. invitation revoked) → `cancelled`, reservation released.

## Retention

| Data | Default retention |
|---|---|
| Delivery rows (metadata) | 90 days **[R]**, plan-configurable (`email.analytics:retention_days`) |
| Subject/recipient plaintext | Recipient stored encrypted, subject snapshot optional; purged at 30 days by default (privacy); hashed recipient retained for dedupe/suppression until delivery retention ends |
| Rendered body | **Not stored** (only template version + variables hash); optional "store rendered body" for Enterprise with explicit retention |
| Events | Same as delivery |
| Aggregated analytics | 13 months |
| Usage events | per [metering](../01-domain-model/usage-metering.md) (independent of delivery retention) |

Purge job runs in `maintenance` queue; tenants can request earlier deletion; legal holds block purge.
