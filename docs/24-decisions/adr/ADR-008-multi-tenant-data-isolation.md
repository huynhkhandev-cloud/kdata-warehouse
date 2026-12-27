# ADR-008: Hybrid multi-tenant isolation: schema-per-workspace default, database-per-tenant option

| Field | Value |
|---|---|
| ID | ADR-008 |
| Title | Hybrid multi-tenant isolation: schema-per-workspace default, database-per-tenant option |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Tenant data must never mix. Options differ in cost, isolation strength and operational burden.

## Decision

Operational data: shared tables with `tenant_id`, enforced by application authorization plus RLS. Warehouse data: schema-per-workspace with dedicated login roles per tier; large or regulated tenants can be promoted to a dedicated database. Cache keys, files and queues are tenant-scoped.

## Alternatives considered

Shared tables with RLS only for warehouse data (weak for arbitrary user SQL); database-per-tenant for all (cost, connection explosion); row-level tenant column in warehouse (unsafe with free SQL).

## Advantages

Strong isolation where user SQL runs; cost-efficient defaults; clear upgrade path.

## Disadvantages

Two isolation models to maintain; migration tooling for promotion; catalog bloat risk.

## Impact

- **Operational:** Provisioning/deprovisioning workflows, role audits.
- **Security:** Per-tenant roles are the primary control; isolation test suite is mandatory.
- **Scalability:** Threshold from S10 decides promotion.

## Consequences

Gateway and schema manager are tenant-aware by construction.

## References

- [tenant isolation](../../06-warehouse/tenant-isolation.md)
- [multi-tenancy](../../03-saas-foundation/multi-tenancy-and-workspaces.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
