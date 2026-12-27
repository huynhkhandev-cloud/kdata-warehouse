# Entitlements and Resolution

The `EntitlementResolver` computes the **effective value** of every dimension for a workspace. It is the single read path ([ADR-026](../../24-decisions/adr/ADR-026-centralized-entitlement-resolution.md)).

## Sources and precedence

```mermaid
flowchart TB
  P0[1. Platform defaults / hard caps] --> R
  P1[2. Pinned plan version values] --> R
  P2[3. Active add-ons: additive] --> R
  P3[4. Enterprise contract terms] --> R
  P4[5. Grants: temporary entitlements] --> R
  P5[6. Overrides: explicit set / deny] --> R
  S[Subscription state restrictions] --> R
  R[Resolver] --> SNAP[Entitlement snapshot]
```

| Step | Merge rule by kind |
|---|---|
| Plan value | Base value |
| Add-on | `switch`: OR; `limit`/`bucket`: **sum**; `set`: union; `config`: add-on may declare `max`/`min` combine |
| Contract | Replaces plan value for the dimensions it lists (can raise or lower, as agreed) |
| Grant (temporary) | Like add-on but with `expires_at`; expiry triggers re-resolution |
| Override | `set_value` replaces; `deny` forces switch off/limit 0; always has `reason`, `actor`, `expires_at` (optional for permanent contract exceptions requiring four-eyes) |
| Platform hard cap | Final clamp: `value = min(value, platform_cap)` where a cap exists (e.g. max upload size) |
| Subscription state | Applied last: `suspended` forces paid-only dimensions to deny; `expired` resolves against the Free version ([lifecycle](subscription-lifecycle.md)) |

Each resolved dimension records its **provenance** (`source`, `source_id`, `expires_at`) so UIs and support can explain "why".

## Snapshot

`entitlements.entitlement_snapshot(workspace_id, revision, document jsonb, source_hash, computed_at)`:

- Recomputed on events: subscription change, add-on change, grant/override change, plan-version migration, platform cap change. Triggered by outbox event `entitlement.invalidate`; also by a periodic sweep (hourly) and grant expiry timers.
- `revision` increases monotonically; consumers cache by `(workspace, revision)`.
- Stored in PostgreSQL (authoritative) and cached in Redis (`ent:{workspace}`) with TTL 5 min and event invalidation. If Redis is unavailable the resolver reads PostgreSQL. Redis is not a source of truth.
- Staleness bound: after an invalidation event is committed, enforcement sees the new snapshot within the invalidation propagation time (target < 2 s **[A]**). For **denying** transitions (suspension, revoke) the gate additionally reads `snapshot.revision` from PostgreSQL on state-changing calls (cheap indexed read) so revocation is immediate for writes.

## Gate API (internal)

```text
check(ctx, key)                         -> Decision     // switch, set membership, config read
checkLimit(ctx, key, current, delta)    -> Decision     // count/size limits (caller supplies locked count)
reserve(ctx, key, qty, idemKey, ttl)    -> Decision + ReservationId   // bucket dimensions
commit(reservationId, actualQty, ref)   -> UsageEvent
release(reservationId, reason)
effective(ctx, key)                     -> EffectiveValue + provenance   // for UIs
```

All callers pass `AccessContext` including `workspace_id`; the gate refuses to run without it (tenant isolation).

## Decisions

Seven outcomes, defined in [quota enforcement policy](../02-policies/quota-enforcement-policy.md). Every denial includes: `code`, `feature`, `dimension`, `limit`, `used`, `resets_at`, `upgrade` hint (plan/add-on keys that would lift it) without exposing internal pricing logic.

## Failure behavior

If the resolver cannot compute a snapshot (database down) the gate returns `UNAVAILABLE_TEMPORARY` for **mutating, consuming** operations (fail closed, to protect quota integrity) and serves the last cached snapshot for **read-only** operations (fail open for reads, bounded to 15 min) **[R]**.
