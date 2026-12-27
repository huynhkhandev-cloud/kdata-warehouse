# Feature Registry

A **feature** is declared once, by the module that owns the capability. This is the mechanism that satisfies "introduce a new quota-controlled feature without duplicating quota enforcement logic" (acceptance #24).

## Declaration

Each module exposes a `FeatureDeclarations` list compiled into the binary and synchronized to `entitlements.feature_definition` at deploy (idempotent upsert by `key`; removing a feature only marks it `deprecated`).

```text
feature {
  key: "email.send", category: "email", owner_module: "email", version: 1,
  description: "Send transactional email through a provider",
  dimensions: [
    { name: "enabled",          kind: switch },
    { name: "monthly_accepted", kind: bucket, unit: "message", reset: subscription_period,
      consume_on: "provider_acceptance", async_on_exhausted: "reject" },
    { name: "daily_max",        kind: rate,   unit: "message", window: "1d" },
    { name: "max_providers",    kind: limit,  unit: "connection" },
    { name: "max_sender_domains", kind: limit, unit: "domain" },
    { name: "max_attachment_bytes", kind: limit, unit: "byte", scope: "per_request" }
  ],
  protected_exemptions: ["security", "billing_critical"]
}
```

Enforcement then needs one line in the use case: `gate.reserve(ctx, "email.send:monthly_accepted", 1, idempotencyKey)`. The gate, the plan editor, the tenant usage page, warning notifications and the platform console all read the registry; no per-feature code is added to them.

## Key rules

| Rule | Detail |
|---|---|
| Stable | `key` and `dimension` names never change; renames are new dimensions with a migration |
| Namespaced | `<domain>.<capability>`; dimension is `snake_case` |
| Typed | `kind` and `unit` are mandatory; value schema derived from kind |
| Metering policy | Each `bucket`/`rate` dimension declares `consume_on`, `async_on_exhausted`, `release_on` (see [accounting rules](../02-policies/usage-accounting-rules.md)); CI fails if missing |
| Independence | Different features do not share buckets unless the declaration says `shares_bucket: <bucket_key>` explicitly (e.g. all AI features may share `ai.tokens.monthly`) |
| Versioned | Changing a dimension's semantics bumps `version`; plan versions record which feature version they were authored against |
| Visibility | `tenant_visible` flag decides whether tenants see the dimension in usage UIs |

## Initial registry (illustrative)

| Feature | Dimensions (kind) |
|---|---|
| `workspace.members` | `max_members` (limit) |
| `connections.manage` | `max_connections` (limit) |
| `ingestion.run` | `monthly_ingested_bytes` (bucket), `max_streams` (limit) |
| `pipeline.execute` | `monthly_runs` (bucket), `max_concurrent` (rate/concurrency), `min_interval_minutes` (config) |
| `pipeline.schedule` | `enabled` (switch), `max_schedules` (limit) |
| `storage.warehouse` | `max_bytes` (limit, gauge) |
| `query.sql_workspace` | `enabled`, `monthly_query_seconds` (bucket), `max_concurrent` (rate), `max_seconds_per_query` (config) |
| `dashboard.builder` | `max_dashboards` (limit), `max_widgets_per_dashboard` (limit) |
| `ai.dashboard_generation` | `monthly_requests` (bucket), shares `ai.tokens.monthly` |
| `email.send`, `email.custom_provider`, `email.template`, `email.ai_template_generation`, `email.analytics`, `email.routing` | see [email matrix](../04-email-management/email-architecture.md#entitlement-packaging) |
| `auth.oidc_custom` | `enabled` |
| `audit.advanced` | `enabled`, `retention_days` (config) |

## Legacy key mapping

`connectors.max → connections.manage:max_connections`; `pipelines.max → pipeline.schedule:max_schedules`; `warehouse.storage_bytes → storage.warehouse:max_bytes`; `query.concurrency → query.sql_workspace:max_concurrent`; `dashboards.max → dashboard.builder:max_dashboards`; `members.max → workspace.members:max_members`; `ai.tokens.monthly → shared bucket ai.tokens.monthly`.

## Registry validation (CI)

Duplicate keys, missing metering policy, unknown `shares_bucket`, plan seed referencing unknown dimensions, and features used in code (`gate.*` call-site scan) but not declared all fail the build.
