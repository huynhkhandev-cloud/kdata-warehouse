import { forgetToken, readToken } from './session.ts'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly body: unknown

  constructor(status: number, code: string, message: string, body: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.body = body
  }
}

export const SESSION_EXPIRED_EVENT = 'kdata:session-expired'

interface RequestOptions {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  readonly json?: unknown
  readonly text?: string
  readonly headers?: Readonly<Record<string, string>>
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** The only place that calls fetch; services wrap it with typed paths. */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { ...options.headers }
  const token = readToken()
  if (token !== null) headers.authorization = `Bearer ${token}`
  let body: string | undefined
  if (options.json !== undefined) {
    headers['content-type'] = 'application/json'
    body = JSON.stringify(options.json)
  } else if (options.text !== undefined) {
    headers['content-type'] = 'text/csv'
    body = options.text
  }
  const response = await fetch(path, { method: options.method ?? 'GET', headers, body })
  const raw = await response.text()
  let parsed: unknown = undefined
  if (raw.length > 0) {
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = raw
    }
  }
  if (!response.ok) {
    if (response.status === 401 && token !== null) {
      forgetToken()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    const code =
      isRecord(parsed) && typeof parsed.code === 'string' ? parsed.code : 'request_failed'
    const message =
      isRecord(parsed) && typeof parsed.message === 'string'
        ? parsed.message
        : `Request failed (${response.status})`
    throw new ApiError(response.status, code, message, parsed)
  }
  return parsed as T
}

export const errorMessage = (error: unknown): string => {
  if (error instanceof ApiError) return `${error.message} [${error.status}]`
  return error instanceof Error ? error.message : 'Unexpected error'
}
