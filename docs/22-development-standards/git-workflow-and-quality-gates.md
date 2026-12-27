# Git Workflow and Quality Gates

Implements the [engineering standards](engineering-standards.md) with executable gates. Commands are in [development.md](../development.md).

## Gates

| Gate | Runs | Blocks |
|---|---|---|
| `pre-commit` (Husky) | `lint-staged` (Prettier check on staged files); if `api/` staged: `blood check`, `blood test`; if `app/` or `platform/` staged: lint and typecheck; secret scan | commit |
| `commit-msg` | commitlint with Conventional Commits; types `feat fix refactor perf test docs build ci chore security revert`; scope required (kebab-case); vague descriptions rejected | commit |
| `pre-push` | format check, lint (oxlint and `blood lint`), typecheck (`tsc -b`, `blood check`), unit tests, docs link check, secret scan, production build, `npm audit --audit-level=high` | push |
| CI `ci.yml` | same web checks plus Blood `check`, `lint`, `test` on a pinned toolchain | merge |
| CI `security.yml` | dependency audit and secret scan on push, pull request and weekly | merge |

`scripts/run-blood.mjs` exits non-zero when Blood is missing, so a gate that cannot run never reports success. `test:integration` fails by design until integration suites exist.

## Commit scopes

Scopes follow architecture: `identity`, `workspaces`, `authorization`, `commercial`, `quotas`, `email`, `connectors`, `ingestion`, `pipelines`, `warehouse`, `catalog`, `analytics`, `dashboards`, `ai`, `security`, `audit`, `storage`, `background`, `database`, `api`, `app`, `platform`, `ci`, `git`, `docs`, `monorepo`. One commit is one coherent change; tests ship with the feature they verify; security and migration changes get their own commits. Never use `--no-verify`, `HUSKY=0`, or force-push.

## Known gaps

- No database migration validation yet (no migrations exist).
- No integration test suites yet (PostgreSQL/Redis); the command fails by design.
- The Blood CI job installs from the upstream installer script at `HEAD`, which is unpinned; only the compiler version is pinned. Not yet exercised on GitHub.
