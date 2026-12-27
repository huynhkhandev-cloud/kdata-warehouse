# ADR-012: Scheduler leader election and worker deployment

| Field | Value |
|---|---|
| ID | ADR-012 |
| Title | Scheduler leader election and worker deployment |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Schedules must fire once per interval across replicas, and workers must scale independently.

## Decision

Run `--role=scheduler` on two or more replicas; leader holds a PostgreSQL advisory lock; schedule evaluation is idempotent by unique `(schedule_id, scheduled_for)`. Workers are stateless replicas. `all` role only for development.

## Alternatives considered

Redis lock (not authoritative); Kubernetes CronJobs (platform lock-in, coarse); external scheduler (new dependency).

## Advantages

No extra infrastructure; correct under double-leader windows.

## Disadvantages

Advisory lock needs a dedicated long-lived connection.

## Impact

- **Operational:** Leader status exported as a metric and alert.
- **Security:** Least privilege DB role for scheduler.
- **Scalability:** Scheduler load small; workers scale.

## Consequences

Failover within seconds; catch-up window bounded as in DAT (20 min) [V].

## References

- [background processing](../../13-backend/background-processing.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
