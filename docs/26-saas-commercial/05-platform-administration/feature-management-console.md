# Platform Console: Feature Management

The feature registry is **declared in code** by modules but **managed operationally** here ([registry](../01-domain-model/feature-registry.md)).

## Screens and actions

| Screen | Capabilities |
|---|---|
| Feature list | Key, category, owner module, version, status (`active`, `deprecated`), dimensions count, plans using it, workspaces with overrides |
| Feature detail | Dimensions (kind, unit, reset, consume-on/async policy — read-only because it is code-defined), descriptions (editable display text/i18n), `tenant_visible`, default quota policy (editable data), usage statistics (adoption, denial rate), dependency on other features |
| Availability controls | **Global kill switch** (`feature_flag`): disable a feature platform-wide (gate returns `temporarily_unavailable`), **percentage/cohort rollout** for new features, per-workspace allow-list for beta features |
| Coverage check | Shows features lacking an admin/monitoring row in the [coverage map](../../15-platform-administration/admin-feature-inventory.md#customer-feature--module--admin--permission--monitoring-coverage-map) and features not present in any plan (warning) |

## Rules

- Operators cannot change a dimension's kind/unit/metering semantics (code change + registry version bump).
- Deprecating a feature requires: no active plan version includes it, or migration plan attached.
- New feature appears as `active` but in **no plan** until added to a plan version: nothing is granted implicitly (default deny).
- Feature descriptions shown to tenants come from here; internal notes stay platform-only.

## Introduction workflow for a new quota-controlled feature (acceptance #24)

1. Module declares feature + dimensions + metering policy in code; CI validates.
2. Use case calls the gate (`reserve`/`check`).
3. Deploy → registry sync → feature shows here.
4. Add dimension values to plan drafts → publish.
5. Tenant UI (usage dashboard, upgrade hints) and platform usage console already render it generically.
No quota logic is written in the feature module beyond the gate call.
