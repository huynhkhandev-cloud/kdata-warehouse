# ADR-001: Blood language production feasibility and gating

| Field | Value |
|---|---|
| ID | ADR-001 |
| Title | Blood language production feasibility and gating |
| Status | Proposed (conditional on spikes S1–S8) |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The backend must be written in Blood. Its own README and SECURITY.md describe it as early pre-alpha with no backward compatibility before 1.0, known ownership-checker gaps, and unaudited cryptography/TLS [V]. Required capabilities (PostgreSQL, Redis, HTTP, JWT, schedule, otel) exist as packages, but gaps remain (G1–G12).

## Decision

Adopt Blood as the implementation language **conditionally**. Phase 0 runs spikes S1–S8; Phase 1 proceeds only on passing results. Security-critical functions (outbound TLS, RS256/JWKS, password hashing, AES-GCM, HMAC verification) use audited native components if their spikes fail. All inter-component contracts (HTTP/JSON, SQL, event envelopes, connector protocol) are language-neutral so any component can be replaced. Compiler version is pinned.

## Alternatives considered

(a) Reject the mandate and use Go/Rust/TypeScript: lower risk but contradicts the requirement. (b) Blood everywhere without gates: unacceptable risk. (c) Blood for domain logic with a native sidecar for crypto/TLS: kept as the fallback.

## Advantages

Honors the mandate; limits blast radius; evidence-based decisions; keeps escape hatches.

## Disadvantages

Phase 0 cost; possible partial FFI/sidecar complexity; hiring pool small.

## Impact

- **Operational:** Pinned compiler, soak and fuzz testing, process supervision, documented debug procedure.
- **Security:** Inbound TLS at proxy; outbound TLS option chosen in S2; no production claims for auth/payments until S2/S3 pass.
- **Scalability:** Single binary with process roles scales horizontally; throughput proven by S6.

## Consequences

Roadmap Phase 0 added; some features may ship behind native shims; ADR amended with spike results.

## References

- [blood-feasibility](../../13-backend/blood-feasibility.md)
- [threat model](../../19-security/threat-model.md)
- [sources](../../25-research/sources.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
