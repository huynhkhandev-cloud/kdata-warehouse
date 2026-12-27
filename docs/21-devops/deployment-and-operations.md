# Deployment and Operations

Self-managed, container-based, cloud-neutral. No Azure-managed services. Target first deployment: **single host or small VM set with Docker Compose** (MVP), with a path to Kubernetes later **[R]** (no Kubernetes work is committed).

## Topology

```mermaid
flowchart TB
  subgraph Edge
    P[Reverse proxy: Caddy/nginx TLS 1.2+/1.3, HTTP/2, limits]
  end
  subgraph Apps
    A[app static files]
    PL[platform static files]
    H[kdata --role=http x N]
    W[kdata --role=worker x N]
    S[kdata --role=scheduler x 2]
  end
  subgraph Data
    OPS[(PostgreSQL ops)]
    WH[(PostgreSQL warehouse)]
    R[(Redis: Docker or Redis Cloud)]
    V[(Files volume)]
  end
  P --> A & PL & H
  H & W & S --> OPS & WH & R & V
```

Static frontends are built artifacts served by the proxy (separate hostnames for `/app`, `/platform`, API, and download origin). Inbound TLS terminates at the proxy, as Blood's own docs recommend **[V]**.

## Containers

| Image | Contents |
|---|---|
| `kdata` | Single Blood-compiled binary, non-root user, read-only root FS, `tmp` and files volumes writable; one image for all roles |
| `app`, `platform` | Static assets (or built into the proxy image) |
| Compose services | `proxy`, `kdata-http`, `kdata-worker`, `kdata-scheduler`, `postgres-ops`, `postgres-warehouse`, `redis` (profile for local only), `mailhog`-equivalent dev sink not needed (`EMAIL_DRY_RUN`) |

Dockerfile principles: multi-stage build (Blood toolchain pinned by commit → minimal runtime), no secrets in layers, healthcheck endpoints, `STOPSIGNAL SIGTERM`, resource limits. Linux x86-64/arm64 only (Blood supported platforms **[V]**). Dockerfiles are authored and linted during implementation (not part of this docs-only task).

## Configuration

Environment variables, validated at boot (fail fast). Secrets from files/secret manager (`*_FILE` convention) not plain env in production.

| Group | Variables (non-exhaustive) |
|---|---|
| Core | `KDATA_ENV`, `KDATA_ROLE`, `KDATA_BASE_URL`, `KDATA_PLATFORM_URL`, `KDATA_LOG_LEVEL` |
| DB | `OPS_DATABASE_URL`, `WAREHOUSE_ADMIN_URL`, `PG_SSLMODE` |
| Redis | `REDIS_URL`, `REDIS_TLS`, `REDIS_KEY_PREFIX`, `REDIS_ENABLED` |
| Files | `KDATA_FILES_ROOT`, `UPLOAD_MAX_BYTES` |
| Identity | `GOOGLE_CLIENT_ID/SECRET`, `KAUTH_ISSUER=https://auth.kwork.io.vn`, `KAUTH_CLIENT_ID/SECRET`, `SESSION_KEY` |
| Email | `CF_ACCOUNT_ID`, `CF_EMAIL_API_TOKEN`, `EMAIL_FROM_DEFAULT`, `EMAIL_DRY_RUN` |
| Payments | `SEPAY_WEBHOOK_SECRET` or API key, `SEPAY_API_TOKEN`, `SEPAY_ACCOUNT`, `SEPAY_BANK` |
| AI | `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` |
| Crypto | `MASTER_KEY_FILE` (envelope root key) |
| Observability | `OTEL_EXPORTER_ENDPOINT`, `METRICS_ADDR` |

Example env files list names only; real values are never committed ([development](../development.md) for local setup).

## Release and migration

1. CI builds image, runs tests, scans; tags by commit.
2. Deploy: run migrator job (expand migrations) → roll out `http` → `worker` → `scheduler` (one at a time) → later contract migration in a following release.
3. Health: `/healthz` (process), `/readyz` (DB, Redis optional, migrations at expected version).
4. Rollback: previous image; migrations are backward compatible for one version (expand/contract).
5. Zero-downtime: ≥ 2 `http` replicas behind the proxy; workers drain gracefully.

## Observability

Blood `otel` and `metrics` packages **[V]** feed OpenTelemetry-compatible exporters (backend choice: self-hosted Grafana stack or SigNoz **[A]**). Signals: RED metrics per route, queue depth/age, job durations, gateway latency/rejects, DB pool saturation, Redis health, outbox lag, scheduler leader, per-integration error rates, disk usage of files volume, billing pipeline counts. Logs are JSON with request/correlation ids, redaction on. Alerts (initial): API 5xx > 2% 5 min, outbox lag > 2 min, queue age > threshold, no scheduler leader for 2 min, dead letters growing, webhook failures, disk > 80%, PG replication/backup failures, certificate expiry < 14 d.

## Backup and recovery

<a id="backup-and-recovery"></a>

| Asset | Strategy | Targets (proposed **[A]**) |
|---|---|---|
| Operational DB | Continuous WAL archiving + daily base backup (pgBackRest or equivalent); PITR | RPO ≤ 5 min, RTO ≤ 1 h |
| Warehouse DB | Same; large installs may rely on rebuildability from sources for Bronze but Silver/Gold backups still required; per-workspace logical dump (`pg_dump -n`) available for tenant export/restore | RPO ≤ 15 min, RTO ≤ 4 h |
| Files volume | Volume snapshot aligned to DB backup, or rsync with checksums | RPO ≤ 24 h |
| Redis | Not backed up (rebuildable) | – |
| Secrets/master key | Stored separately from DB backups, escrowed offline with dual control | – |
| Config | Versioned infra definitions | – |

Restore drills monthly, restoring to an isolated environment and running smoke + integrity tests; results recorded. Tenant-level restore (single workspace) is a documented procedure using schema dumps plus metadata reconciliation. Disaster recovery to another host: documented runbook; multi-region is out of scope.

## Capacity and cost levers

Warehouse sizing driven by schema count (S10), connection counts (pools keyed per workspace tier), temp space, and long-query limits. Scale-up path: dedicate warehouse DB per large tenant ([tenancy](../06-warehouse/tenant-isolation.md)).

## Runbooks (to be written during implementation)

Outbox backlog, Redis outage, stuck runs, SePay webhook failure, Cloudflare email failure, restore, rotating secrets, suspending a tenant, scheduler failover.
