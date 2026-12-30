import { z } from 'zod'

export const postgresConfigSchema = z.object({
  host: z.string().trim().min(1),
  port: z.coerce.number().int().min(1).max(65535).default(5432),
  database: z.string().trim().min(1),
  username: z.string().trim().min(1),
  password: z.string().default(''),
  ssl_mode: z.enum(['require', 'verify-full', 'disable']).default('require'),
})

export type PostgresFormValues = z.infer<typeof postgresConfigSchema>

/** Parses a `postgres://user:pass@host:port/db?sslmode=...` connection string into form fields. */
export function parsePostgresUrl(raw: string): Partial<PostgresFormValues> | null {
  // Providers often hand out the link wrapped, as `psql '...'` or `DATABASE_URL="..."`.
  const trimmed = raw
    .trim()
    .replace(/^(psql\s+|[A-Z_]+=)/, '')
    .replace(/^(['"])(.*)\1$/, '$2')
  if (!/^postgres(ql)?:\/\//i.test(trimmed)) return null
  try {
    const u = new URL(trimmed)
    const db = u.pathname.replace(/^\//, '')
    const ssl = u.searchParams.get('sslmode')
    return {
      host: u.hostname,
      port: u.port ? Number(u.port) : 5432,
      database: db,
      username: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      ssl_mode: ssl === 'disable' || ssl === 'verify-full' || ssl === 'require' ? ssl : 'require',
    }
  } catch {
    return null
  }
}

export function isForbiddenHost(host: string): boolean {
  const h = host.trim().toLowerCase()
  if (!h) return true
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true
  }
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return true
  return false
}

export function validateFirebaseJson(raw: string): { ok: true; projectId: string } | { ok: false } {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (
      parsed.type === 'service_account' &&
      typeof parsed.project_id === 'string' &&
      parsed.project_id.trim().length > 0 &&
      typeof parsed.client_email === 'string' &&
      parsed.client_email.includes('@') &&
      typeof parsed.private_key === 'string' &&
      parsed.private_key.includes('PRIVATE KEY')
    ) {
      return { ok: true, projectId: parsed.project_id.trim() }
    }
    return { ok: false }
  } catch {
    return { ok: false }
  }
}
