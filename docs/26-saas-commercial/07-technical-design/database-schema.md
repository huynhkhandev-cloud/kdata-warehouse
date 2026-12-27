# Database Schema (Conceptual)

Operational DB `kdata_ops` ([operational database](../../18-database/operational-database.md) conventions apply: schema per module, ULID ids, `tenant_id` leading index column, RLS defense-in-depth, forward-only migrations). Module ownership refines the earlier `billing` schema: new schemas **`entitlements`** (features, plans, entitlements, buckets, quotas) and **`metering`** (usage), while `billing` keeps invoices/payments and subscriptions lifecycle operations, and `email`/`ai` own their tables. Names are conceptual starting points; overlap with existing tables (`billing.plan`, `billing.entitlement_override`, `billing.usage_event`, `billing.meter`) is resolved by **moving** them into `entitlements`/`metering` (no duplicates).

## ER overview

```mermaid
erDiagram
  FEATURE_DEFINITION ||--o{ PLAN_FEATURE : configured
  PLAN ||--o{ PLAN_VERSION : has
  PLAN_VERSION ||--o{ PLAN_FEATURE : contains
  PLAN_VERSION ||--o{ WORKSPACE_SUBSCRIPTION : pinned
  WORKSPACE ||--|| WORKSPACE_SUBSCRIPTION : current
  WORKSPACE_SUBSCRIPTION ||--o{ SUBSCRIPTION_EVENT : logs
  WORKSPACE ||--|| ENTITLEMENT_SNAPSHOT : resolved
  WORKSPACE ||--o{ RESOURCE_BUCKET : has
  RESOURCE_BUCKET ||--o{ BUCKET_ALLOCATION : funded_by
  RESOURCE_BUCKET ||--o{ USAGE_RESERVATION : holds
  RESOURCE_BUCKET ||--o{ USAGE_EVENT : charged
  USAGE_EVENT ||--o{ USAGE_AGGREGATE : rolled_into
  QUOTA_POLICY ||--o{ PLAN_FEATURE : applies
  ADDON ||--o{ ADDON_SUBSCRIPTION : purchased
  WORKSPACE ||--o{ WORKSPACE_EMAIL_PROVIDER : configures
  WORKSPACE_EMAIL_PROVIDER ||--o{ EMAIL_SENDER_IDENTITY : verifies
  WORKSPACE ||--o{ EMAIL_TEMPLATE : owns
  EMAIL_TEMPLATE ||--o{ EMAIL_TEMPLATE_VERSION : versions
  WORKSPACE ||--o{ EMAIL_DELIVERY : sends
  EMAIL_DELIVERY ||--o{ EMAIL_DELIVERY_EVENT : receives
  EMAIL_DELIVERY ||--o{ EMAIL_DELIVERY_ATTEMPT : tries
  WORKSPACE ||--o{ AI_USAGE_RECORD : attributed
```

## Entity specifications

Legend: **UQ** unique constraints, **IX** indexes, **TI** tenant isolation, **LC** lifecycle, **AU** audit, **RT** retention.

### Catalogue (platform-scoped, no tenant column)

| Entity | Purpose / key fields | Relationships | UQ | IX | TI | LC | AU | RT |
|---|---|---|---|---|---|---|---|---|
| `FeatureDefinition` (`entitlements.feature_definition`) | Registry rows: `key`, `category`, `owner_module`, `version`, `description`, `dimensions jsonb`, `tenant_visible`, `status` | → plan_feature | `key` | `category` | Global read-only to tenants via API projection | active→deprecated | Sync events | Forever |
| `Plan` | `id`, `key`, `name`, `kind`, `public`, `status`, `sort_order` | → plan_version | `key` | – | Global | active→archived | `platform_audit` | Forever |
| `PlanVersion` | `id`, `plan_id`, `number`, `state`, `effective_from`, `change_summary`, `published_at/by` | → plan_feature, plan_price, subscription | `(plan_id, number)`; one `published` latest per plan by partial index on `state` | `(plan_id, state)` | Global | draft→published→deprecated→retired; **immutable once published** (trigger) | audit with diff | Forever |
| `PlanFeature` | `plan_version_id`, `feature_key`, `dimension`, `value jsonb`, `quota_policy_id` | → feature_definition, quota_policy | `(plan_version_id, feature_key, dimension)` | `feature_key` | Global | with version | with version | Forever |
| `PlanPrice` | `plan_version_id`, `period`, `amount_minor`, `currency` | | `(plan_version_id, period, currency)` | | Global | | | Forever |
| `QuotaPolicy` | thresholds, overage, reset, rollover, async behavior, notify roles, hints | → plan_feature | `(scope, feature_key, dimension, version)` | | Global | versioned | audit | Forever |
| `AddOn` / `AddOnVersion` | `key`, `kind`, features/values/merge, prices | → addon_subscription | `key`; `(addon_id, number)` | | Global | like plans | audit | Forever |
| `EmailProviderDefinition` (`email.provider_definition`) | `key`, `adapter`, `capabilities jsonb`, `config_schema`, `status` | → workspace_email_provider | `key` | | Global | | seed/migration | Forever |
| `EmailCategory` | `key`, `protected`, `required_vars`, `default_template_key` | | `key` | | Global | | | Forever |

### Subscription and entitlement (workspace-scoped)

| Entity | Purpose / key fields | Relationships | UQ | IX | TI | LC | AU | RT |
|---|---|---|---|---|---|---|---|---|
| `WorkspaceSubscription` (`billing.workspace_subscription`) | `workspace_id`, `plan_version_id`, `state`, period dates, grace/suspend timestamps, `cancel_at_period_end`, `billing_account_id` | → plan_version, events | **partial UQ `(workspace_id) WHERE state <> 'expired'`** (one live subscription) | `(state, period_end)` for scheduler; `(tenant_id, workspace_id)` | `tenant_id` col + RLS; composite FK to workspace | see state machine | `SubscriptionEvent` | 10 y **[A]** |
| `SubscriptionEvent` | append-only: `subscription_id`, `type`, `from/to`, `actor`, `reason`, `payload` | → subscription | `(subscription_id, seq)` | `(workspace_id, occurred_at)` | RLS | immutable | itself the audit | 10 y |
| `PendingPlanChange` | scheduled change | → subscription | one pending per subscription | `effective_at` | RLS | pending→applied/cancelled | events | until applied + 1 y |
| `EntitlementSnapshot` (`FeatureEntitlement` materialization) | `workspace_id`, `revision`, `document jsonb` (all effective dims + provenance), `source_hash`, `computed_at` | | `(workspace_id, revision)`; current pointer `workspace.entitlement_revision` | `(workspace_id, revision DESC)` | RLS | superseded rows pruned (keep last 20) | recompute reason | 90 d for old revisions |
| `EntitlementGrant` | temporary additive grants | | – | `(workspace_id, expires_at)` | RLS | active→expired/revoked | `platform_audit` | 7 y |
| `EntitlementOverride` | set/deny/unset, workspace or user scope | | partial UQ active per `(scope_id, key)` | `(scope_id, key)` | workspace/user scoped; platform access only | active→revoked/expired | `platform_audit`, four-eyes fields | 7 y |
| `AddOnSubscription` | `workspace_id`, `addon_version_id`, `state`, `quantity`, period | → addon_version | one active per `(workspace, addon)` unless stackable | `(state, period_end)` | RLS | | events | 10 y |

### Quota and usage

| Entity | Purpose / key fields | Relationships | UQ | IX | TI | LC | AU | RT |
|---|---|---|---|---|---|---|---|---|
| `ResourceBucket` (`entitlements.resource_bucket`) | `workspace_id`, `bucket_key` (`feature:dimension`), `period_start/end`, `allowance`, `consumed`, `reserved`, `overage_consumed`, `warn_level`, `state` (`open`,`closed`), `unit` | → allocations, reservations | `(workspace_id, bucket_key, period_start)`; CHECK `consumed + reserved <= allowance` (unless overage) | `(workspace_id, bucket_key, period_end)`; `(state, period_end)` for roller | RLS + app predicate | open→closed | usage events | 25 months |
| `BucketAllocation` | `bucket_id`, `source_type` (`plan`,`addon`,`grant`,`override`,`rollover`), `source_id`, `amount`, `consumed`, `expires_at`, `priority` | → bucket | `(bucket_id, source_type, source_id)` | `(bucket_id, expires_at)` | via bucket | | events | with bucket |
| `UsageReservation` | `bucket_id`, `quantity`, `state` (`reserved`,`committed`,`released`,`expired`,`uncertain`), `idempotency_key`, `expires_at`, `owner_ref`, `committed_event_id` | → bucket, usage_event | `(workspace_id, idempotency_key)` | `(state, expires_at)` for reaper | RLS | state machine | events | 90 d after final |
| `UsageEvent` (`metering.usage_event`) | see [metering](../01-domain-model/usage-metering.md) | → bucket | `(workspace_id, idempotency_key)` | `(workspace_id, feature_key, occurred_at)`, `(workspace_id, period_start, dimension)`; BRIN on `occurred_at`; **partitioned monthly** | RLS; append-only grants | immutable | itself | 25 months then archive |
| `UsageAggregate` | `workspace_id`, `feature_key`, `dimension`, `grain` (`hour`,`day`,`period`), `bucket_start`, `quantity`, `event_count`, `by jsonb` | derived | `(workspace_id, feature_key, dimension, grain, bucket_start)` | same | RLS | upsert; rebuildable | n/a | hour 90 d, day 25 mo, period 7 y |
| `QuotaEnforcementEvent` | `workspace_id`, `feature_key`, `dimension`, `decision`, `actor_id`, `resource_ref`, `first_at`, `last_at`, `count` | | `(workspace_id, feature_key, dimension, decision, period_start)` (aggregated row) | `(workspace_id, last_at)` | RLS | upsert | is audit-grade log | 13 months |
| `QuotaNotification` | one per `(bucket_id, threshold)` | | `(bucket_id, threshold)` | | RLS | | | with bucket |
| `ConcurrencySlot` | semaphore leases: `workspace_id`, `key`, `owner`, `lease_expires_at` | | `(workspace_id, key, owner)` | `(lease_expires_at)` | RLS | leased→released | – | until released |
| `PlatformSetting` / `UserLimitOverride` | global limits, user overrides | | key | | platform | | `platform_audit` | Forever |

### Email (workspace-scoped; module `email`)

| Entity | Purpose / key fields | Relationships | UQ | IX | TI | LC | AU | RT |
|---|---|---|---|---|---|---|---|---|
| `WorkspaceEmailProvider` | connection: `workspace_id`, `provider_key`, `name`, `status`, `is_default`, `config jsonb` (non-secret), `secret_ref`, `health`, `webhook_token_hash`, `webhook_basic_auth_secret_ref` | → definition, secret, identities | `(workspace_id, name)`; partial UQ `(workspace_id) WHERE is_default` | `(workspace_id, status)` | RLS; composite FKs from rules/identities `(workspace_id, id)` | draft→active→disabled→deleted | config audit (no secrets) | until deleted + 30 d |
| `EmailSenderIdentity` | `connection_id`, `from_email`, `display_name`, `reply_to`, `domain`, `verification_state`, `dns_records`, `default_locale`, `is_default` | → provider | `(workspace_id, from_email)` | `(workspace_id, domain)` | RLS + composite FK | | audit | with connection |
| `EmailRoutingRule` | category → ordered connections, `fallback_policy` | → providers | `(workspace_id, category)` | | RLS | | audit | |
| `EmailTemplate`, `EmailTemplateVersion`, `EmailTemplateBinding` | see [templates](../04-email-management/email-template-management.md) | | `(workspace_id, key)`; `(template_id, locale, number)` | `(workspace_id, category, status)` | RLS | draft/published immutable | audit incl. AI source | versions per entitlement; deleted → 30 d |
| `EmailDelivery` | see [lifecycle](../04-email-management/email-delivery-lifecycle.md) | → attempts, events, reservation | `(workspace_id, idempotency_key)` | `(workspace_id, created_at DESC)`, `(state, next_attempt_at)` for dispatch, `(workspace_id, recipient_hash)` | RLS; **partitioned monthly** | state machine | attempts/events | 90 d default |
| `EmailDeliveryAttempt`, `EmailDeliveryEvent` | | | `(delivery_id, n)`; `(delivery_id, provider_event_id)` | `(delivery_id)` | via delivery | immutable | | with delivery |
| `EmailSuppression` | | | `(workspace_id, address_hash)` | | RLS | | | per policy / until expiry |
| `EmailStatsRollup` | hourly counts | derived | `(workspace_id, hour, provider, category, template_id, state)` | | RLS | rebuildable | | 13 months |
| `AIUsageRecord` (`ai.usage_record`) | see [AI templates](../04-email-management/ai-template-generation.md) | → usage_event | `(workspace_id, request_id)` | `(workspace_id, created_at)` | RLS | immutable | itself | 25 months |

### Ownership guard

`tenancy.workspace(owner_user_id, state)` with index `(owner_user_id) WHERE state IN counted` for fast counting; ownership limit enforcement uses the user-row lock ([policy](../02-policies/workspace-ownership-limits.md)). `tenancy.workspace_ownership_transfer(id, workspace_id, from_user, to_user, state, expires_at)`.

## Key DDL excerpts (illustrative)

```sql
CREATE TABLE entitlements.resource_bucket (
  id           text PRIMARY KEY,
  tenant_id    text NOT NULL,
  workspace_id text NOT NULL,
  bucket_key   text NOT NULL,                 -- 'email.send:monthly_accepted'
  period_start timestamptz NOT NULL,
  period_end   timestamptz NOT NULL,
  allowance    bigint NOT NULL CHECK (allowance >= 0),
  consumed     bigint NOT NULL DEFAULT 0 CHECK (consumed >= 0),
  reserved     bigint NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  overage_consumed bigint NOT NULL DEFAULT 0,
  warn_level   smallint NOT NULL DEFAULT 0,
  state        text NOT NULL DEFAULT 'open',
  UNIQUE (workspace_id, bucket_key, period_start),
  CHECK (consumed + reserved <= allowance + overage_consumed)
);

CREATE TABLE metering.usage_event (
  id text NOT NULL, workspace_id text NOT NULL, idempotency_key text NOT NULL,
  feature_key text NOT NULL, dimension text NOT NULL, quantity bigint NOT NULL,
  occurred_at timestamptz NOT NULL, /* … */
  UNIQUE (workspace_id, idempotency_key, occurred_at)   -- partition key must be in the unique index
) PARTITION BY RANGE (occurred_at);
```

> Partitioned unique constraints must include the partition key; the idempotency check therefore also consults a small non-partitioned `metering.idempotency_ledger(workspace_id, idempotency_key)` (`PRIMARY KEY`) written in the same transaction **[R]**. Retention of that ledger equals event retention.

## Migration and seed notes

Seed data (feature registry sync, Free plan, email categories/definitions) are idempotent upserts executed after migrations; plan seeds are fixtures for dev/staging only. All migrations have up tests and, for destructive contract steps, a verified backup precondition ([operations](../../21-devops/deployment-and-operations.md#backup-and-recovery)).
