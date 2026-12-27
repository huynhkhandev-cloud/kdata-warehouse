# Redis Integration

Redis (Redis Cloud in production **or** a Docker container locally/self-hosted) is used for queue notification via Streams, caching, rate-limit counters and short-lived locks. **It is not a system of record**: PostgreSQL holds jobs' durable state, and the platform must tolerate total Redis loss ([ADR-013](../24-decisions/adr/ADR-013-redis-queue-technology.md)).

## Uses

| Use | Structure | Durability need |
|---|---|---|
| Job notification/delivery | Streams + consumer groups per queue | Rebuildable from PG outbox |
| Entitlement cache | Hash/String with TTL, invalidated by event | None |
| Semantic/dashboard result cache | String (compressed) with TTL and tags | None |
| Rate limiting | Counters/tokens (also available in-process `ratelimit`) | None |
| Distributed locks | Avoided; use PG advisory locks | – |
| Session cache | String keyed by token hash | Falls back to PG |
| SSE fan-out / run events | Pub/Sub or Stream | Best effort |

## Streams usage

Producers `XADD queue:<name> MAXLEN ~ N`; consumers `XREADGROUP`; `XACK` after success; `XAUTOCLAIM` for idle pending entries; `XPENDING` for monitoring. These commands are standard Redis Streams commands (recalled; re-verify against Redis docs for the chosen server version, see [sources](../25-research/sources.md)). Blood's `pkg/redis` offers raw `cmd`/`cmd_strs` but **no typed Streams API [V]**, so a thin wrapper module builds commands and parses RESP replies; correctness covered by integration tests (S4).

## Blood client constraints [V]

Single blocking connection per client, no built-in pooling, no Sentinel/Cluster routing, TLS 1.3 only. Consequences:

- Use a pool of single connections via `pkg/pool`; dedicate separate connections to blocking `XREADGROUP` loops.
- Target **standalone** Redis (Redis Cloud endpoint exposes a single endpoint; cluster mode off). Redis Cloud TLS version support must be confirmed in spike S4 **[U]**. Redis Cloud may not require TLS on all plans; if TLS 1.3 is not offered, use a private network/VPC peering or a local TLS proxy.
- Reconnect with backoff; on reconnect re-establish consumer group membership (idempotent `XGROUP CREATE ... MKSTREAM`).

## Configuration

| Variable | Meaning |
|---|---|
| `REDIS_URL` | `redis://` or `rediss://` URL (Redis Cloud or `redis` Docker service) |
| `REDIS_TLS` | on/off |
| `REDIS_KEY_PREFIX` | environment prefix (`kdata:prod:`) |
| `REDIS_STREAM_MAXLEN` | approximate trim |
| `REDIS_ENABLED` | if false, system falls back to PG polling queue (slower, functional) |

Local: Docker Compose service `redis:7` with AOF disabled in dev, optional password. Key design: all keys are prefixed; tenant-scoped keys embed `workspace_id`; no secrets in keys.

## Failure behavior

| Failure | Behavior |
|---|---|
| Redis down | Outbox keeps rows undispatched; workers poll PG `outbox` and `step` tables at reduced rate; cache bypassed; rate limits fall back to in-process; alert raised |
| Eviction | Caches treated as droppable; Streams use `noeviction` policy on a dedicated database/instance; Redis Cloud must not share an evicting instance with streams **[R]** |
| Memory growth | `MAXLEN ~` trim, TTLs on all cache keys, dead-letter in PG not Redis |
| Split brain / failover | Duplicate deliveries possible; handlers idempotent |

## Security

Password/ACL user per environment; least-privilege ACL (no `FLUSHALL`, `CONFIG`, `KEYS`); TLS where available; secret in secrets module/env; no sensitive payloads in streams (carry ids, not data).

## Fallback decision

If S4 fails (e.g. client instability), the queue is implemented with PostgreSQL (`SKIP LOCKED` + `LISTEN/NOTIFY`, which `pkg/pg` supports **[V]**) and Redis is limited to cache or dropped. The outbox design makes this swap local to the messaging module.
