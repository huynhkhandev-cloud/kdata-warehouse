# Operational Database

PostgreSQL database `kdata_ops` holds platform state: identity, tenancy, configuration, orchestration state, metadata, semantics, dashboards, billing, messaging. It is **separate from the warehouse database** (customer data) ([ADR-005](../24-decisions/adr/ADR-005-postgresql-operational-database.md), [ADR-006](../24-decisions/adr/ADR-006-postgresql-warehouse-architecture.md)). Separation lets each scale, back up, and fail independently and prevents any warehouse role from reaching platform tables.

## Conventions

| Rule | Detail |
|---|---|
| Schema per module | One PostgreSQL schema per module (`identity`, `tenancy`, …); the owning module is the only writer; other modules read through its application API or published events, not by joining its tables **[R]** |
| IDs | ULID/UUIDv7 text or uuid, generated in the application; time-sortable |
| Tenant column | Every tenant-scoped table has `tenant_id` (and `workspace_id` where applicable), indexed as the leading column |
| RLS | Enabled as defense-in-depth on tenant-scoped tables; the app role sets `SET LOCAL app.tenant_id`; policies compare it. RLS is a safety net, not the primary control; table owner/migration roles bypass it |
| Timestamps | `created_at`, `updated_at` `timestamptz` UTC; soft delete via `deleted_at` only where recovery is required |
| Money | Integer minor units (VND has none) + currency code |
| JSON | `jsonb` only for documents with schema validation at the app (dashboards, provider payloads) |
| Migrations | Forward-only, versioned SQL in `api/migrations/operational/<module>/NNNN_name.sql`, applied by a migration runner with advisory lock; expand/contract for zero-downtime; each migration has a test that applies on an empty DB and on a snapshot |
| Constraints | FKs within a module; cross-module references by id with deferred integrity checks (job) to avoid hard coupling **[R]** |
| Naming | snake_case, singular table names, `*_id` for references |
| Retention | Partition/purge large append-only tables (audit, usage events, outbox) by month |

## Domain and table ownership

| Module (schema) | Principal tables | Notes |
|---|---|---|
| `identity` | `user`, `external_identity`, `credential`, `session`, `provider`, `api_token`, `email_verification`, `password_reset`, `login_attempt` | secrets hashed |
| `access` | `role`, `permission`, `role_permission`, `membership`, `group`, `group_member`, `resource_grant`, `policy` | permission catalog seeded from code |
| `tenancy` | `tenant`, `workspace`, `invitation`, `tenant_setting`, `workspace_setting`, `warehouse_binding` | `warehouse_binding` maps workspace → warehouse DB/schemas/roles |
| `secrets` | `secret`, `secret_version`, `key` | ciphertext only; envelope encryption (crypto availability G4) |
| `audit` | `audit_event` (partitioned) | append-only; role forbids UPDATE/DELETE |
| `messaging` | `outbox`, `processed`, `dead_letter` | [outbox](../17-storage-and-messaging/outbox-and-queue.md) |
| `email` | `template_version`, `delivery`, `suppression` | |
| `notifications` | `notification`, `preference` | in-app + email preferences |
| `files` | `file` | [file storage](../17-storage-and-messaging/file-storage.md) |
| `connectors` | `connector_version`, `connection`, `connection_test` | secret refs only |
| `ingestion` | `source_object`, `sync_config`, `checkpoint_mirror` | authoritative checkpoints live in the warehouse `_ctl` |
| `orchestration` | `pipeline`, `pipeline_version`, `task`, `schedule`, `run`, `stage`, `step`, `step_attempt`, `run_event` | leases, states per DAT-derived model |
| `transformation` | `model`, `model_version`, `macro` | SQL templates |
| `quality` | `test`, `test_result`, `profile` | |
| `warehouse` | `dataset`, `dataset_version`, `dataset_column`, `schema_change` | catalog of warehouse objects |
| `query` | `execution`, `saved_query`, `query_folder`, `spool` | execution history |
| `metadata` | `entity`, `edge`, `tag`, `glossary_term`, `ownership`, `search_doc` | graph + search projections |
| `semantics` | `semantic_model`, `dimension`, `measure`, `metric`, `relationship`, `policy`, `version` | |
| `dashboards` | `dashboard`, `dashboard_version`, `dashboard_dependency`, `dashboard_share`, `folder` | [schema](../10-analytics-and-bi/dashboard-schema-and-runtime.md) |
| `ai` | `interaction`, `feedback`, `evaluation_case`, `provider_config` | |
| `billing` | `product`, `plan`, `price`, `meter`, `entitlement_template`, `subscription`, `subscription_event`, `invoice`, `invoice_line`, `payment_transaction`, `provider_event`, `credit`, `usage_event` (partitioned), `usage_aggregate`, `entitlement_override` | modeled after Polar's concepts of products, meters, subscriptions, orders ([subscriptions](../03-saas-foundation/subscriptions-and-entitlements.md)) |
| `platform_admin` | `staff_user`, `staff_role`, `platform_audit`, `feature_flag`, `announcement`, `access_grant` (break-glass) | |

## Key table sketches

```sql
-- illustrative DDL; final DDL belongs to migrations
CREATE TABLE tenancy.workspace (
  id            text PRIMARY KEY,
  tenant_id     text NOT NULL REFERENCES tenancy.tenant(id),
  slug          text NOT NULL,
  state         text NOT NULL CHECK (state IN ('provisioning','active','suspended','deleting','deleted')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug)
);

CREATE TABLE orchestration.step (
  id              text PRIMARY KEY,
  run_id          text NOT NULL,
  tenant_id       text NOT NULL,
  state           text NOT NULL,           -- Queued, Submitting, SubmissionUnknown, Running, Succeeded, Failed, Cancelled, Skipped
  lease_owner     text,
  lease_expires_at timestamptz,
  attempt         int NOT NULL DEFAULT 0
);
CREATE INDEX step_claim_idx ON orchestration.step (state, lease_expires_at) WHERE state IN ('Queued','Running');
```

## Roles

| Role | Rights |
|---|---|
| `kdata_migrator` | owns objects, DDL; used only by the migration job |
| `kdata_app` | DML on module schemas; no DDL; subject to RLS |
| `kdata_readonly_ops` | analytics/reporting for the platform operator (aggregates) |
| `kdata_audit_writer` | INSERT only on `audit` |

## Scale and operations

Expected hot tables: `step`, `run_event`, `outbox`, `usage_event`, `audit_event`, `execution`. Mitigations: partitioning, autovacuum tuning, retention jobs, indexes reviewed per query; connection budget via pooling; read replica for reporting later **[A]**. Backup/restore and PITR: [operations](../21-devops/deployment-and-operations.md#backup-and-recovery).

## Open points

Whether `kdata_ops` and warehouse share one PostgreSQL *cluster* in small installs is allowed (separate databases, separate roles) but not recommended for production; the binding table supports either **[R]**.
