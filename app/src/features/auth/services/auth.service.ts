import type { TFunction } from 'i18next'
import { ApiError, apiFetch } from '../../../lib/api/client.ts'

export interface CurrentUser {
  readonly id: string
  readonly email: string
  readonly display_name: string
}

export type OAuthProvider = 'google' | 'kauth'

export const OAUTH_PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: 'Google',
  kauth: 'KAuth',
}

export interface InvitationPreview {
  readonly workspace_id?: string
  readonly workspace_name: string
  readonly email: string
  readonly role: string
  readonly expires_at?: string
  readonly accepted?: boolean
  readonly expired?: boolean
}

export const register = (email: string, password: string, displayName: string) =>
  apiFetch<CurrentUser>('/v1/auth/register', {
    method: 'POST',
    json: { email, password, display_name: displayName },
  })

export const login = (email: string, password: string) =>
  apiFetch<{ token: string; user_id: string }>('/v1/auth/login', {
    method: 'POST',
    json: { email, password },
  })

export const logout = () => apiFetch<void>('/v1/auth/logout', { method: 'POST' })

export const fetchCurrentUser = () => apiFetch<CurrentUser>('/v1/me')

export const forgotPassword = (email: string) =>
  apiFetch<void>('/v1/auth/password/forgot', {
    method: 'POST',
    json: { email },
  })

export const resetPassword = (token: string, newPassword: string) =>
  apiFetch<void>('/v1/auth/password/reset', {
    method: 'POST',
    json: { token, new_password: newPassword },
  })

export const verifyEmail = (token: string) =>
  apiFetch<{ email?: string }>('/v1/auth/email/verify', {
    method: 'POST',
    json: { token },
  })

export const previewInvitation = (token: string) =>
  apiFetch<InvitationPreview>(`/v1/invitations/${encodeURIComponent(token)}`)

export const acceptInvitation = (token: string) =>
  apiFetch<{ workspace_id?: string }>(`/v1/invitations/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
  })

export const oauthStartUrl = (provider: OAuthProvider, returnTo: string) =>
  `/v1/auth/oidc/${provider}/start?return=${encodeURIComponent(returnTo)}`

export function translateAuthError(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    if (
      error.status === 401 ||
      error.code === 'invalid_credentials' ||
      error.code === 'unauthorized'
    ) {
      return t('auth.apiErrors.invalidCredentials')
    }
    if (
      error.status === 409 ||
      error.code === 'email_already_exists' ||
      error.code === 'conflict'
    ) {
      return t('auth.apiErrors.emailExists')
    }
    if (error.status === 429 || error.code === 'rate_limited') {
      return t('auth.apiErrors.rateLimited')
    }
    if (error.status === 404 || error.status === 501) {
      return t('auth.apiErrors.endpointUnavailable')
    }
    return error.message
  }
  return error instanceof Error ? error.message : t('errors.generic')
}
