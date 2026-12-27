# Platform Console: Plan Management

Part of `/platform` ([platform app](../../14-frontend/platform-app-architecture.md)); extends the admin inventory domains 4–7 ([inventory](../../15-platform-administration/admin-feature-inventory.md)). Permissions `platform:plan:*`, `platform:subscription:*` ([roles](../../15-platform-administration/platform-roles-and-access.md)).

## Screens

| Screen | Capabilities |
|---|---|
| Plans list | Create plan, archive, filter by status, see subscriber counts per version |
| Plan detail | Versions timeline (`draft/published/deprecated/retired`), diff between versions (dimension-level), subscribers per version |
| Version editor | Clone from version → edit prices, billing periods (month/year), attach features, set per-dimension values, quota policy (thresholds, overage, reset, rollover, async behavior), publish checklist |
| Publish | Validation report (see [plans](../01-domain-model/plans-and-plan-versions.md#version-lifecycle)); "impact preview": new subscriptions only; no changes to existing subscribers; confirmation with typed plan name; four-eyes when the plan has > N subscribers or price changes |
| Migration wizard | Choose source/target versions, selector, strategy, notice days; dry-run report; schedule; progress; rollback within notice ([migration](../02-policies/plan-change-and-migration.md)) |
| Subscriptions | Search by workspace/tenant/owner; view state, pinned version, period, invoices; actions: assign/override plan (reason), extend grace, comp period, cancel, reactivate |
| Add-ons | CRUD add-ons and versions, compatibility, price; subscriber list |
| Enterprise contracts | Create custom version/contract terms; approvals; documents reference |
| Payments | Invoices, SePay transactions, unmatched/partial/duplicate queues, assign-to-invoice, manual mark paid (four-eyes), refund records ([reconciliation](../03-billing/payment-reconciliation.md)) |
| Free plan | Same editor; additional warnings because it affects all new workspaces |

## Rules

1. Published versions are read-only; "Edit" = new draft.
2. Archiving a plan hides it from tenants but keeps pinned subscriptions valid.
3. Every mutation writes `platform_audit` with before/after hashes and diff; unlimited detail retained 7 years **[A]**.
4. Dangerous actions (publish Free, migrate, assign plan) require reason, show scope, and follow four-eyes where defined.
5. No code deploy needed to add/modify plans, features' *values*, prices, thresholds, add-ons (acceptance #10 requirement); new **feature definitions** come from code declarations and appear automatically in the editor ([feature console](feature-management-console.md)).

## Seeds and environments

Plan definitions can be exported/imported as JSON for promotion staging → production (`plan_bundle`), validated and applied as a new draft, never overwriting published data.
