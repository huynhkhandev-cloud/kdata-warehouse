# ADR-026: Centralized entitlement resolution

| Field | Value |
|---|---|
| ID | ADR-026 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Every module needs to know what a workspace may do. Earlier docs scattered keys (`connectors.max`, `ai.tokens.monthly`) and implied per-module checks.

## Problem

Independent limit checks in each module drift, bypass each other and cannot be changed without code.

## Options considered

(1) Per-module checks against plan constants. (2) A shared library reading plan tables on each call. (3) A single resolver producing a materialized per-workspace snapshot, with one gate API used by all modules. (4) External entitlement service (Polar-style) — rejected: external dependency, not in brief.

## Decision

Option 3: `EntitlementResolver` merges platform caps, pinned plan version, add-ons, contract, grants and overrides into a versioned snapshot (PostgreSQL authoritative, Redis cache). Modules call `EntitlementGate` only. Features are declared in a code registry; all values are data.

## Trade-offs

One more hot-path dependency; snapshot invalidation complexity; staleness bounds must be managed (writes re-check revision in PG).

## Security implications

Default deny for undeclared features; tenants cannot see provenance reasons; resolver reads no tenant data beyond the workspace; platform APIs separated.

## Operational implications

Cache invalidation events, hourly sweep, metrics for revision lag; platform console explains provenance.

## Migration implications

Existing `billing.entitlement_override` and `entitlement_grant` concepts move to `entitlements`; old key names mapped ([registry](../../26-saas-commercial/01-domain-model/feature-registry.md)).

## References

- [entitlements](../../26-saas-commercial/01-domain-model/entitlements.md)
- [feature registry](../../26-saas-commercial/01-domain-model/feature-registry.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
