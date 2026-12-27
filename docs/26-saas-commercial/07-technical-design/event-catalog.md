# Event Catalog

Events use the common envelope ([outbox](../../17-storage-and-messaging/outbox-and-queue.md#envelope)): `id`, `type`, `version`, `tenant_id`, `workspace_id`, `occurred_at`, `actor`, `correlation_id`, `causation_id`, `data`. Data carries ids and minimal facts — **never** secrets, email bodies, prompts or recipient plaintext.

## Commercial

| Event | Emitted by | Key data | Consumers |
|---|---|---|---|
| `workspace.created` | tenancy | workspace_id, owner_id, subscription_id | warehouse provisioning, email (`welcome`), metering init |
| `workspace.ownership_transferred` | tenancy | workspace_id, from, to | audit, email |
| `subscription.provisioned` | billing | plan_version_id (Free) | entitlements, audit |
| `subscription.state_changed` | billing | from, to, reason | entitlements (invalidate), email (notices), orchestration (pause/resume), admin |
| `subscription.plan_change_scheduled/applied/cancelled` | billing | target_plan_version_id, effective_at | entitlements, email |
| `plan_version.published/deprecated` | entitlements | plan_version_id | platform UI cache, audit |
| `plan_migration.executed` | entitlements | migration_id, counts | audit, email notices |
| `entitlement.invalidate` | any change source | workspace_id, reason | resolver (recompute), cache |
| `entitlement.snapshot_changed` | entitlements | workspace_id, revision, diff summary | email (limit changes), orchestration, ui SSE |
| `entitlement.override_changed` / `grant_expiring` | entitlements | override_id | audit, email |
| `quota.threshold_reached` | entitlements | bucket_key, threshold, used, limit, resets_at | notifications (email + banner) |
| `quota.exhausted` | entitlements | bucket_key | notifications, platform analytics |
| `quota.reset` | entitlements | bucket_key, new_period | notifications re-arm |
| `usage.event.recorded` | metering | usage_event_id | aggregator |
| `usage.reconciliation.discrepancy` | metering | workspace, bucket, delta | alerts |
| `invoice.issued/paid/overdue/voided` | billing | invoice_id, amount | subscription, email, entitlements |
| `payment.event.received` | billing (webhook) | provider_event_id | matcher |
| `payment.unmatched` | billing | provider_event_id | admin queue, digest |
| `addon.activated/expired` | billing | addon_subscription_id | entitlements |

## Email and AI

| Event | Emitted by | Consumers |
|---|---|---|
| `email.delivery.requested` | any module via email service | delivery worker |
| `email.delivery.accepted/failed/suppressed/cancelled` | email | metering (commit/release), originating module (optional), stats |
| `email.delivery.uncertain` | email | uncertain-resolver, ops alerts |
| `email.provider_event.received` | webhook endpoint | reducer |
| `email.delivery.delivered/bounced/complained` | reducer | analytics, suppression, alerts |
| `email.provider.health_changed` | email | admin, tenant notice (connection error) |
| `email.provider.credentials_rotated` | email | audit |
| `email.template.published/restored` | email | audit |
| `email.suppression.added` | email | stats |
| `ai.usage.recorded` | ai | metering |
| `ai.template.generated` | email/ai | audit |

## Rules

- Names are `domain.entity.verb_past`; versions bump on breaking payload change; consumers tolerate unknown fields.
- Each event has an owner module (single writer) and a documented consumer list; adding a consumer needs no producer change.
- Idempotency keys for consumers: event id; for domain effects: natural keys (invoice id, delivery id, reservation id).
- Events about security-relevant admin changes are also written to `platform_audit` synchronously, not only via outbox.
