# Blood Feasibility Assessment

Blood (https://github.com/anomalyco/blood) is the mandated backend language. This document records what was **verified** from its repository, what is missing, and which spikes must pass before any production commitment. It does not claim Blood is production-ready; its own documentation says the opposite ([ADR-001](../24-decisions/adr/ADR-001-blood-production-feasibility.md)).

## Verified facts [V]

| Area | Finding (source: repository README, SECURITY.md, package docs, GitHub API, read in this session) |
|---|---|
| Maturity | Self-described early pre-alpha; no backward compatibility before 1.0; ownership checker has known gaps; MIT license; default branch `dev`; self-hosting compiler |
| Security statement | Cryptography and TLS are unaudited; "do not use in production" for them; recommended: terminate TLS in a front proxy (Caddy/nginx/HAProxy/Cloudflare) or link an audited native library; Argon2 is outside constant-time CI checks; `std.SecureMap` exists for untrusted keys |
| Platforms | macOS 15+ Apple Silicon, Linux x86-64/arm64; Windows experimental |
| Language | Effects (`needs`/`fails`/`provide`), `service`/`layer`, structured concurrency, derives (`http.Api`, `sql.Row`, `std.Json`); no imports (full paths), no `dyn`, no associated types, no `/* */` comments |
| Project model | `package.blood` (caps, `Dep`/`Grant`), `workspace.blood`, tests in `*_tests.blood` |
| Packages | `pg`, `redis`, `http`, `jwt` (early), `schedule`, `otel`, `metrics`, `ratelimit`, `pool`, `csv`, `parquet`, `arrow`, `decimal`, `config`, `tls`, `kv`, `cache` |
| `pkg/pg` | SCRAM-SHA-256 (MD5 rejected), COPY in/out, pipelines, transactions/savepoints, LISTEN/NOTIFY; IPv4-only dial; TLS 1.3 only |
| `pkg/redis` | RESP2/3, raw `cmd`/`cmd_strs`; no typed Streams commands listed; single blocking connection; no pooling, Sentinel or Cluster routing; TLS 1.3 only |
| `pkg/http` | Client defaults refuse cleartext and private IPs |
| `pkg/schedule` | Retry/backoff/jitter and cron |

## Gaps

| ID | Gap | Impact | Mitigation options | Spike |
|---|---|---|---|---|
| G1 | No SQL Server / MySQL driver | Cannot reproduce DAT's CDC source or MySQL sources in-process | Phase 1 sources: PostgreSQL, files/CSV, REST. Later: FFI to a native driver, or a connector sidecar speaking a small protocol ([connector framework](../05-data-platform/connector-framework.md)) | S1 |
| G2 | Unaudited TLS for outbound calls (Cloudflare, SePay API, Google, KAuth, AI provider) | Confidentiality/authenticity risk on secrets and tokens | (a) accept and document, (b) egress proxy performing TLS (local Caddy/HAProxy or a sidecar) with plain loopback hop to Blood, (c) FFI to audited library. Recommendation: (b) pending S2 | S2 |
| G3 | RSA/JWKS verification unconfirmed in `pkg/jwt` | OIDC ID-token verification | FFI/native verifier, sidecar, or alternative discovered during S2 | S2 |
| G4 | AES-GCM, HMAC-SHA256 timing-safe compare, TOTP availability unconfirmed | Secrets encryption at rest, SePay HMAC webhook verification, MFA | Verify `std.crypto` surface; otherwise FFI to audited lib | S3 |
| G5 | Redis client lacks pooling, cluster/sentinel, typed Streams; TLS 1.3 only | Redis Cloud compatibility; throughput of worker + cache | Own wrapper over raw commands; connection-per-fiber/pool of single connections via `pkg/pool`; verify provider accepts TLS 1.3; fall back to PG-based queue ([ADR-013](../24-decisions/adr/ADR-013-redis-queue-technology.md)) | S4 |
| G6 | **No PostgreSQL SQL parser** | Cannot analyze arbitrary user SQL safely in-process | Rely on DB-enforced controls; tokenizer-level checks; `EXPLAIN`-based validation ([query gateway](../07-data-workspace/query-gateway.md)) | S1 |
| G7 | Ownership checker has known gaps; pre-alpha compiler | Memory-safety/UB risk in long-running servers | Soak tests, fuzzing, process supervision with fast restart, small FFI surface, pin compiler version | S7 |
| G8 | IPv4-only dial and TLS 1.3-only in `pg` | Managed PostgreSQL providers with IPv6-only or TLS 1.2 | Choose providers accordingly or private network without TLS; use a local TLS-terminating proxy | S1 |
| G9 | Ecosystem breadth: ORM/migrations/OpenAPI/validation libraries absent | More handwritten infrastructure | Thin SQL layer with `sql.Row` derives; migration runner written in-house; OpenAPI emitted from `http.Api` if supported **[U]** | S6 |
| G10 | Decimal and columnar packages' maturity unknown (`decimal`, `parquet`, `arrow`, `csv`) | Ingestion correctness | Contract tests against fixtures; PG-side casting; avoid in-process arithmetic where possible | S5 |
| G11 | Tooling: debugger, profiler, container build, CI images | Operability | Build image in CI on Linux; use `otel` and `metrics`; verify core-dump/stack capture | S8 |
| G12 | Hiring/knowledge risk and bus factor of a niche language | Delivery | Keep modules small and well-tested; ADR documents; keep escape hatch: contracts (HTTP/OpenAPI, SQL, events) are language-neutral | n/a |

## Blood constraints that shape the design

1. **One binary, process roles** (`http`, `worker`, `scheduler`) rather than microservices: fewer cross-process contracts to build with an immature stack ([ADR-002](../24-decisions/adr/ADR-002-backend-modular-monolith.md), [ADR-025](../24-decisions/adr/ADR-025-shared-backend-background-worker.md)).
2. **No imports; full paths** and package capability grants: modules are packages with explicit `Dep`/`Grant`, which maps naturally to module boundaries, enforced additionally by a dependency-lint in CI.
3. **Effects/services/layers** map to Clean Architecture ports: application layer declares required services (`needs`), infrastructure provides layers. Domain code has no effects beyond pure computation.
4. **Database-enforced security** instead of SQL parsing (G6).
5. **TLS terminated at the edge** for inbound traffic; outbound TLS strategy unresolved (G2).
6. **PostgreSQL is the source of truth for state**, with Redis used for notification and cache; losing Redis must not lose work ([outbox and queue](../17-storage-and-messaging/outbox-and-queue.md)).
7. **Contracts are language-neutral** (HTTP JSON, SQL, event envelopes, connector protocol) so any component could be replaced by another language if Blood fails the spikes.
8. **Avoid cleverness**: no macros beyond derives, no dynamic dispatch (no `dyn`) → explicit enums/tables of handlers.
9. **Compiler pinning**: exact compiler commit pinned in the build; upgrades are planned events.

## Spikes (go/no-go gates)

| Spike | Question | Pass criteria (proposed) | Time-box |
|---|---|---|---|
| S1 | Is `pkg/pg` adequate for gateway + warehouse work (COPY, cursors, cancel, pooling, SCRAM, TLS to managed PG)? | Sustained 200 concurrent short queries; 1 GB COPY in/out; cancel works; no leaks over 24 h; read-only cursor pattern works | 1 week |
| S2 | Outbound TLS and RS256/JWKS | Verify Google and KAuth tokens end-to-end; call Cloudflare/SePay APIs through chosen TLS option; decision recorded | 1 week |
| S3 | Crypto surface (Argon2id, AES-GCM, HMAC, random, TOTP) | Known-answer vectors pass; constant-time compare available; if not, native shim chosen | 3 days |
| S4 | Redis client viability (Streams via raw commands, reconnect, TLS 1.3 with Redis Cloud, local Docker) | Consumer groups, ack, autoclaim, backlog 100k items; recovery after connection loss | 1 week |
| S5 | Data-format packages (`csv`, `parquet`, `arrow`, `decimal`) | Ingest 1 GB CSV and Parquet fixtures with type fidelity | 1 week |
| S6 | HTTP server production behavior (routing, middleware, multipart upload, SSE, graceful shutdown, limits, request id, CORS) | Load test 500 rps with p99 targets; slowloris/limits behave; upload 500 MB streaming | 1 week |
| S7 | Soak, concurrency and memory safety (worker leases, structured concurrency, fault injection) | 72 h soak with no crash/leak; fuzz parsers (formula, template, tokenizer) | 2 weeks |
| S8 | Build, packaging and observability (Docker image, CI, otel export, metrics, crash capture); **project structure rules**: `caps: []` semantics for pure domain packages, whether package cycles are rejected, CI commands (`blood check`, `blood lint`, `blood test`, formatter), `arch_check` feasibility | Reproducible image; traces/metrics visible; documented debug procedure; a reference slice builds with the [layer layout](../22-development-standards/backend-code-organization.md) and `arch_check` passes | 4 days |
| S9 | DuckDB integration option for heavy transforms | Only if PG-only ELT misses performance targets | deferred |
| S11 | SMTP submission client (no SMTP package exists): STARTTLS/implicit TLS to common servers, AUTH, MIME building; HTML sanitizer allow-list implementation | Send via three public SMTP services; TLS 1.3-only limitation understood (STARTTLS servers on TLS 1.2 fail?); sanitizer fuzzed against an XSS corpus | 1 week |
| S10 | Schema-per-workspace scale cap in PostgreSQL | Characterize catalog bloat, migration time and backup time at 1k/5k/10k schemas; record threshold for DB-per-tenant promotion | 1 week |

**Go/no-go rule [R]:** Phase 1 starts with S1, S2, S3, S4, S6 (foundations). If S2 or S3 fail without an acceptable mitigation, the security-critical paths (auth, secrets, webhook verification) move behind audited native components, and the team re-evaluates whether Blood remains the right host language. This document intentionally does not pre-decide that outcome.

## Verdict

Feasible for a **prototype and internal alpha**; **not demonstrated** for production. Production claims are gated on S1–S8 results recorded here, with evidence (benchmark outputs, test logs) linked from the spike reports.
