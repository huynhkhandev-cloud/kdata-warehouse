import type { PostgresDraft } from '../components/wizard/postgres-fields.tsx'
import { parsePostgresUrl } from '../schemas/source.schema.ts'

const SSL_MODES: readonly PostgresDraft['ssl_mode'][] = ['require', 'verify-full', 'disable']

export function pgConfigJson(pg: PostgresDraft): string {
  return JSON.stringify({
    host: pg.host.trim(),
    port: Number(pg.port) || 5432,
    database: pg.database.trim(),
    username: pg.username.trim(),
    ssl_mode: pg.ssl_mode,
  })
}

/** The saved connection, without a password: the server never sends it back. */
export function pgDraftFromConfig(configJson: string): PostgresDraft {
  let saved: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(configJson)
    if (typeof parsed === 'object' && parsed !== null) saved = parsed as Record<string, unknown>
  } catch {
    // An unreadable config leaves the form blank.
  }
  const text = (key: string) => (typeof saved[key] === 'string' ? saved[key] : '')
  return {
    host: text('host'),
    port: typeof saved.port === 'number' ? String(saved.port) : '5432',
    database: text('database'),
    username: text('username'),
    password: '',
    ssl_mode: SSL_MODES.find((mode) => mode === saved.ssl_mode) ?? 'require',
  }
}

/** Fills the form from a connection link; null when the link cannot be read. */
export function pgDraftFromLink(prev: PostgresDraft, link: string): PostgresDraft | null {
  const parsed = parsePostgresUrl(link)
  if (!parsed) return null
  return {
    host: parsed.host || prev.host,
    port: parsed.port ? String(parsed.port) : prev.port,
    database: parsed.database || prev.database,
    username: parsed.username || prev.username,
    password: parsed.password || prev.password,
    ssl_mode: parsed.ssl_mode ?? prev.ssl_mode,
  }
}
