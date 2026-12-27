// Runs a Blood verb inside /api and propagates its exit code. Fails loudly when Blood is missing:
// a quality gate that cannot run must never report success.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const verb = process.argv[2]
if (!verb) {
  console.error('usage: node scripts/run-blood.mjs <check|lint|test|build> [args...]')
  process.exit(2)
}

function findBlood() {
  const candidates = [process.env.BLOOD_BIN, join(homedir(), '.blood', 'bin', 'blood')].filter(Boolean)
  for (const path of candidates) if (existsSync(path)) return path
  const probe = spawnSync('blood', ['--version'], { encoding: 'utf8' })
  return probe.status === 0 ? 'blood' : null
}

const blood = findBlood()
if (!blood) {
  console.error('Blood toolchain not found. Install it (see docs/development.md) or set BLOOD_BIN.')
  process.exit(127)
}

const result = spawnSync(blood, [verb, ...process.argv.slice(3)], {
  cwd: resolve(import.meta.dirname, '..', 'api'),
  stdio: 'inherit',
})
process.exit(result.status ?? 1)
