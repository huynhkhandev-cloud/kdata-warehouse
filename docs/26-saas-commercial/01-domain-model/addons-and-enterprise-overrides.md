# Add-ons, Grants, Contracts and Overrides

All four are **additive or exceptional layers** on top of the pinned plan version; they never mutate it ([entitlements](entitlements.md#sources-and-precedence)).

## Add-ons

| Entity | Fields |
|---|---|
| `addon` | `id`, `key`, `name`, `status`, `kind` (`recurring`, `one_time_pack`), `compatible_plan_keys` |
| `addon_version` | immutable, with `addon_feature(feature_key, dimension, value, merge: add \| set_max)`, price(s) |
| `addon_subscription` | `workspace_id`, `addon_version_id`, `state` (`active`, `cancel_scheduled`, `expired`), `quantity`, `period_start/end`, `invoice_id` |

Examples **[A]**: "+10,000 emails/month" (recurring, adds to `email.send:monthly_accepted`), "AI token pack 1M" (one-time, expires in 12 months, rollover), "extra sender domain".

- Recurring add-ons follow the base subscription period and are invoiced with it; one-time packs create a `bucket_allocation` with `expires_at` and `source_type=addon`.
- Add-ons pause with a suspended subscription and expire with it; packs already purchased keep their expiry but are unusable while suspended **[R]**.
- Add-on purchase is a later phase ([roadmap](../../23-roadmap/implementation-roadmap.md#commercial-and-email-program)); the domain and resolver support it from Phase 1.

## Grants (temporary entitlements)

`entitlement_grant(id, workspace_id, feature_key, dimension, value, merge, reason, granted_by, starts_at, expires_at, ticket_ref)`. Used for trials of features, goodwill credits, incident compensation. Always expires (max 90 days unless four-eyes approved). Expiry emits `entitlement.invalidate`.

## Enterprise contracts

`custom_enterprise` plan versions or a `contract` record listing dimension values agreed commercially. Linked to one billing account, with start/end, renewal terms, billing method (manual invoice). Contract values override plan values; the contract document reference is stored (file, not content). Contract changes are versioned and approved (four-eyes).

## Overrides

`entitlement_override(id, workspace_id|user_id, key, op: set|deny|unset, value, reason, actor, approver, expires_at, created_at, revoked_at)`.

- Workspace scope: any dimension. User scope: user-level limits only (e.g. `user.workspaces.owned.max`).
- `deny` is used for abuse/legal holds and always wins except over platform hard caps (which are upper bounds, not floors).
- Every create/revoke is audited (`platform_audit` + `subscription_event`) and notifies the workspace owners where policy requires. See [override console](../05-platform-administration/entitlement-override-management.md).

## Interaction with plan versions

Overrides, grants and add-ons reference **dimensions**, not plan versions, so a plan migration does not lose them; a migration that removes a dimension fails validation when an override references it unless the operator resolves it.
