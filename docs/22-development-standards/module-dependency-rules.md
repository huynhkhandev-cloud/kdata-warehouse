# Module Dependency Rules

Defines allowed dependency direction and how it is validated. Diagram and layer definitions live in [backend code organization](backend-code-organization.md#dependency-layers); this page lists the rules and the allow-list.

## Allowed direction

```mermaid
flowchart LR
  presentation --> application
  application --> domain
  infrastructure --> application
  bootstrap --> presentation
  bootstrap --> infrastructure
  application -.->|ports| infrastructure
```

- `domain` depends on nothing but the `shared` kernel.
- `application` depends on `domain`, `shared`, and **other modules' public contracts** from lower layers.
- `infrastructure` implements `application` ports; may depend on `infrastructure/*` technical clients.
- `presentation` depends on `application` and `shared`.
- Only `bootstrap` sees concrete adapters (composition root).

## Cross-module communication

| Need | Mechanism |
|---|---|
| Synchronous query/command to a lower-layer module | its public facade service |
| Notification to a higher-layer or unrelated module | domain event via outbox ([event catalog](../26-saas-commercial/07-technical-design/event-catalog.md)) |
| Lower layer needs data owned by higher layer | inverted port declared by the lower layer, adapter provided in `bootstrap` |
| Reading another module's data | never SQL; use contract or a read model fed by events |

## Known cross-module edges (initial allow-list)

| From | To | Via | Reason |
|---|---|---|---|
| every module | `entitlements` | `EntitlementGate` | single enforcement point |
| every module | `audit`, `messaging`, `secrets` | contracts | platform services |
| `workspaces.creation` | `entitlements` | `ProvisionFreeContext` port | Free plan provisioning (ADR-029) |
| `email` | `entitlements`, `metering` | gate | quota enforcement |
| `email` | `secrets` | `SecretStore` | credentials |
| `ai` | `entitlements` | gate | token/request quota |
| `billing` | `entitlements`, `email` | snapshot recompute, reminders | lifecycle |
| `notifications` | `email` | `EmailService` | outbound |
| `platform_admin` | most contracts | read | consoles |

Any edge not in this table needs a documented reason before merge (PR adds the row).

## Validation

`tools/arch_check` parses `package.blood` dependency edges and source references against the table and layer matrix, fails on cycles, and emits a Mermaid graph artifact on each CI run **[R]**. Blood itself refuses `internal/` package edges outside the owning subtree **[V]**; whether it rejects package cycles is **[U]** and is verified in spike S8.
