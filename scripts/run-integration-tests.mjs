// Integration tests need isolated PostgreSQL and Redis (docker compose). None exist yet; fail instead of
// pretending success so this gate cannot be mistaken for coverage.
console.error('No integration test suites are implemented yet (repositories, outbox, billing webhooks).')
console.error('This command fails by design until they exist; see docs/22-development-standards.')
process.exit(1)
