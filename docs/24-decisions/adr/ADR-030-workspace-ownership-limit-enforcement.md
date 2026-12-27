# ADR-030: Workspace ownership limit enforcement

| Field | Value |
|---|---|
| ID | ADR-030 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Users may own up to 3 workspaces (configurable, overridable); membership must not count; concurrent creation must not bypass the limit.

## Problem

Choose a race-free enforcement point and counting policy.

## Options considered

(1) Application-level count check (racy). (2) Unique/exclusion constraint (cannot express N>1 simply). (3) Serialize per user with a row lock and recheck inside the transaction, plus a deferred constraint trigger as defense. (4) Advisory lock per user.

## Decision

Option 3: `SELECT … FROM user FOR UPDATE`, count owned workspaces in counted states, insert; trigger as backstop; transfers lock both users in id order; soft-deleted workspaces do not count but creation is rate-limited; limit from platform setting with per-user override.

## Trade-offs

Per-user serialization (negligible contention); rate-limit policy for deleted workspaces is a product choice.

## Security implications

Prevents Free-plan farming; override changes audited.

## Operational implications

Setting editable in console; metrics on rejections.

## Migration implications

This **amends** the one-workspace-per-tenant v1 statement in [multi-tenancy](../../03-saas-foundation/multi-tenancy-and-workspaces.md): the workspace is the commercial unit, owned by users.

## References

- [ownership limits](../../26-saas-commercial/02-policies/workspace-ownership-limits.md)
- [concurrency tests](../../26-saas-commercial/08-testing/quota-concurrency-tests.md#ownership-limit-race)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
