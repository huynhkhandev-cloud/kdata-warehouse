import { apiFetch } from '../../../lib/api/client.ts'

export interface ConsentRequest {
  readonly client_id: string
  readonly redirect_uri: string
  readonly code_challenge: string
  readonly state: string
  readonly workspace_id: string
  readonly scopes: readonly string[]
  readonly approval_mode: boolean
}

export const describeClient = (clientId: string, redirectUri: string) =>
  apiFetch<{ client_name: string }>(
    `/v1/oauth/consent?${new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri })}`,
  )

export const approveConsent = (body: ConsentRequest) =>
  apiFetch<{ redirect_url: string }>('/v1/oauth/consent', { method: 'POST', json: body })

/** Where "Cancel" sends the browser. Only use after the server accepted the redirect address. */
export function denyUrl(redirectUri: string, state: string): string {
  const url = new URL(redirectUri)
  url.searchParams.set('error', 'access_denied')
  if (state !== '') url.searchParams.set('state', state)
  return url.toString()
}
