# Plans and Plan Versions

## Model

```mermaid
erDiagram
  PLAN ||--o{ PLAN_VERSION : versions
  PLAN_VERSION ||--o{ PLAN_FEATURE : contains
  PLAN_VERSION ||--o{ PLAN_PRICE : priced
  FEATURE_DEFINITION ||--o{ PLAN_FEATURE : configured_by
  PLAN_VERSION ||--o{ WORKSPACE_SUBSCRIPTION : pinned_by
  PLAN_VERSION ||--o{ PLAN_MIGRATION : from_to
```

| Entity | Key fields |
|---|---|
| `plan` | `id`, `key` (`free`, `starter`, …), `name`, `status` (`active`, `archived`), `kind` (`standard`, `custom_enterprise`), `sort_order`, `public` |
| `plan_version` | `id`, `plan_id`, `number`, `state` (`draft`, `published`, `deprecated`, `retired`), `effective_from`, `published_by/at`, `change_summary`, `supersedes_version_id` |
| `plan_feature` | `plan_version_id`, `feature_key`, `dimension`, `value jsonb`, `quota_policy_id` |
| `plan_price` | `plan_version_id`, `billing_period` (`month`, `year`), `amount_minor`, `currency` (VND), `tax_mode` |

Prices live per version so a price change is a new version. Free has a price of 0 and no payment path.

## Version lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> published: publish (validated, immutable)
  published --> deprecated: new version supersedes; no new subscriptions
  deprecated --> retired: zero subscriptions pinned
  draft --> [*]: discard
```

Rules:

1. **Published versions are immutable** (DB trigger forbids UPDATE on published rows' children). Edits create a new draft cloned from the latest version.
2. Publishing validates: every referenced feature/dimension exists, value types match the registry, no negative limits, thresholds ascending, all *required* dimensions of included features present, Free plan includes the mandatory baseline features (workspace usable without payment).
3. A workspace is **pinned** to the version at subscription time ([ADR-036](../../24-decisions/adr/ADR-036-subscription-plan-versioning.md)). Publishing never changes existing subscriptions. Moving subscriptions to a new version is an explicit, audited [plan migration](../02-policies/plan-change-and-migration.md).
4. New purchases and upgrades use the latest `published` version of the target plan. `deprecated` versions stay valid for existing subscribers.
5. `custom_enterprise` plans are single-customer versions created by platform admins ([add-ons and overrides](addons-and-enterprise-overrides.md)).

## Configuration is data

The illustrative matrix in the brief (Free/Starter/Professional/Enterprise rows) is seed data in `plan_feature`, not code. Values such as Free "100 emails/month" are examples; final numbers are a product decision **[U]**. A seed file `api/migrations/operational/entitlements/seed_plans.yaml`-style fixture (to be created in implementation) loads the initial catalogue for dev and staging; production catalogue is created in the platform console.

## Discovery

`GET /v1/plans` returns published, public plan versions with tenant-visible features and prices; platform-only metadata (internal notes, cost basis) never appears ([API](../07-technical-design/api-contracts.md)).
