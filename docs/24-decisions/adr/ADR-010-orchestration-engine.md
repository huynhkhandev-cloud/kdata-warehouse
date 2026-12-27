# ADR-010: Self-managed orchestration engine derived from DAT's run/step model

| Field | Value |
|---|---|
| ID | ADR-010 |
| Title | Self-managed orchestration engine derived from DAT's run/step model |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

DAT's NestJS `refresh-orchestration` implemented plan→stages→steps with dependency derivation, leases, recovery policy and run/step state machines [V]. ADF triggers are Azure-managed and must go.

## Decision

Reimplement the proven model in the `orchestration` module: durable state in PostgreSQL, claim via `SKIP LOCKED` with leases, dependencies from produced/consumed assets, per-workspace concurrency, recovery policy, scheduler leader by advisory lock. Redis only wakes workers.

## Alternatives considered

Airflow/Dagster (extra runtimes, Python, ops burden; used as design references only, recalled); Temporal (new infrastructure); cron + scripts (no state).

## Advantages

Reuse of a battle-tested design; fewer moving parts; tenant-aware.

## Disadvantages

We own correctness of a workflow engine.

## Impact

- **Operational:** Metrics for queue age, lease expiry; admin tooling for stuck runs.
- **Security:** Tenant-scoped execution and secrets access.
- **Scalability:** Throughput bound by PG claim rate; adequate for target scale **[A]**.

## Consequences

Heavy testing of crash and recovery paths.

## References

- [orchestration engine](../../05-data-platform/orchestration-engine.md)
- [background processing](../../13-backend/background-processing.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
