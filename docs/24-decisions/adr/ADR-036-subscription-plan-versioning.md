# ADR-036: Subscription plan versioning

| Field | Value |
|---|---|
| ID | ADR-036 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Plans change over time; silent edits would alter customer agreements.

## Problem

Decide whether workspaces follow the latest plan or a pinned version.

## Options considered

(1) Follow latest (silent changes). (2) Copy plan values into each subscription (hard to analyze/migrate). (3) Immutable plan versions, subscriptions pinned, explicit audited migrations with notice.

## Decision

Option 3: draft→published→deprecated→retired; pinned `plan_version_id`; migration strategies (`beneficial_auto`, `notice_required`, `opt_in`, `contractual`); Free version migrations need notice for reductions.

## Trade-offs

Many versions in circulation; support must read provenance; migrations need tooling.

## Security implications

Prevents unauthorized entitlement changes; audit of publish/migrate.

## Operational implications

Version retirement criteria; reports by version.

## Migration implications

Replaces implicit 'plan = current values' assumption; seed script creates Free v1.

## References

- [plans](../../26-saas-commercial/01-domain-model/plans-and-plan-versions.md)
- [plan change](../../26-saas-commercial/02-policies/plan-change-and-migration.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
