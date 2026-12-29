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

## npm scripts behind the gates

| Script | What it runs |
|---|---|
| `npm run format:check` | Prettier check over ts, tsx, json, css, md, yml |
| `npm run lint` | `lint:api` (`blood lint`) then `lint:web` (workspaces) |
| `npm run typecheck` | `blood check` and `tsc -b` per workspace |
| `npm test` | `test:unit`: `blood test` and workspace unit tests |
| `npm run test:integration` | `scripts/run-integration-tests.mjs`; fails until suites exist |
| `npm run build` | workspace builds, then `blood check` |
| `npm run docs:check` | `scripts/check-docs-links.mjs`: every relative link and anchor in `docs/` must resolve |
| `npm run secrets:check` | `scripts/check-no-secrets.mjs` |
| `npm run check` | format, lint, typecheck, test, docs and secrets in sequence |

Hooks live in `.husky/` (`pre-commit`, `commit-msg`, `pre-push`). Run `npm run check` before asking for review; when only docs changed, `npm run docs:check` is the fast gate.

## Branches

Day-to-day work lands on `develop` (the default branch); `main` also exists. Backend work is committed in small feature commits (for example `feat(data-sources): replace the name and endpoint of a source`) with tests in the same commit.
