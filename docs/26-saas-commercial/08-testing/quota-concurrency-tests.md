# Quota Concurrency Tests

Run against real PostgreSQL (READ COMMITTED, the default) with N parallel clients/connections; deterministic seeds for bucket state. Each test asserts **invariants after the run**, not timing.

## Invariants

I1 `consumed + reserved ≤ allowance (+ overage)`; I2 `Σ usage_event.quantity (period) = consumed`; I3 reservation count by state matches bucket `reserved`; I4 no duplicate `idempotency_key`; I5 number of successes = min(requests, available).

## Cases

| ID | Setup | Action | Expected |
|---|---|---|---|
| Q1 | 1 unit left | 50 concurrent `reserve(1)` distinct keys | exactly 1 `allowed`, 49 `quota_exhausted` |
| Q2 | 100 units, 1000 concurrent distinct requests | reserve+commit | exactly 100 succeed; I1–I3 hold |
| Q3 | 1 unit left | same idempotency key ×20 concurrently | 1 reservation, all callers receive the same decision; consumed ≤ 1 |
| Q4 | reservations then crash simulation (no commit) | wait TTL; reaper | units returned; subsequent reserve succeeds |
| Q5 | commit retried 10× | | one usage event; consumed incremented once |
| Q6 | AI partial commit | reserve 1000, commit 400 | consumed +400, reserved −1000, available restored 600 |
| Q7 | Period boundary | reserves racing `buckets.roll` | each unit charged to exactly one period; none lost |
| Q8 | Allowance change mid-flight | upgrade adds allocation during contention | no lost updates; allowance = Σ allocations |
| Q9 | Gauge limit: 2 connections limit, 0 used | 20 concurrent creates | exactly 2 created (advisory lock) |
| Q10 | Rate limit `daily_max` | concurrent sends at boundary | counts per UTC day correct |
| Q11 | Concurrency slots | 20 queries, limit 5 | ≤ 5 running at any instant; crashed holder's lease expires |
| Q12 | Deadlock check | transfer ownership A→B and B→A simultaneously | no deadlock (ordered locks); counts correct |

<a id="ownership-limit-race"></a>

## Ownership limit race

User with 2 owned; 10 parallel `POST /workspaces` (distinct idempotency keys) → exactly 1 `201`, 9 `409 workspace_limit_reached`; with 0 owned and 10 parallel → exactly 3. Parallel `transfer to U` where U has 2 owned and 3 incoming → 1 succeeds. Same idempotency key repeated → single workspace.

## Email-specific

E1: 1 unit left, two requests to different providers/categories → one queued, one `402`. E2: fallback after `NotSent` reuses the same reservation (consumed=1 after provider B accepts). E3: worker killed after provider accepted → recovery commits once.

## Tooling

Test harness spawns concurrent tasks (Blood structured concurrency, spike S7) or an external driver; also run with `pgbench`-style custom scripts for contention profiles; failure injection via test hooks (pause points) on reserve/commit boundaries. Soak: 1 h continuous mixed reservations with random crashes; reconciliation must report zero drift.
