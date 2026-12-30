import { z } from 'zod'
import type { TFunction } from 'i18next'

export const MIN_PASSWORD_LENGTH = 12

const emailRule = (t: TFunction) =>
  z
    .string()
    .trim()
    .pipe(z.email(t('auth.errEmail')))
const passwordRule = (t: TFunction) =>
  z.string().min(MIN_PASSWORD_LENGTH, t('auth.errPassword', { count: MIN_PASSWORD_LENGTH }))

/** UX-only validation; the API validates authoritatively. */
export const loginSchema = (t: TFunction) =>
  z.object({
    email: emailRule(t),
    password: passwordRule(t),
  })

export const signupSchema = (t: TFunction) =>
  loginSchema(t).extend({ displayName: z.string().trim().min(1, t('auth.errName')) })

export const forgotPasswordSchema = (t: TFunction) =>
  z.object({
    email: emailRule(t),
  })

export const resetPasswordSchema = (t: TFunction) =>
  z.object({
    token: z.string().trim().min(1),
    password: passwordRule(t),
  })

export type LoginValues = z.infer<ReturnType<typeof loginSchema>>
export type SignupValues = z.infer<ReturnType<typeof signupSchema>>
export type ForgotPasswordValues = z.infer<ReturnType<typeof forgotPasswordSchema>>
export type ResetPasswordValues = z.infer<ReturnType<typeof resetPasswordSchema>>

/** Evaluates password entropy across 4 steps calibrated to KData's 12+ character policy. */
export function passwordStrength(value: string): number {
  return [
    value.length >= MIN_PASSWORD_LENGTH,
    value.length >= 16,
    /[a-z]/.test(value) && /[A-Z]/.test(value),
    /\d/.test(value) && /[^A-Za-z0-9]/.test(value),
  ].filter(Boolean).length
}

/** Rejects open-redirect targets while preserving internal path + query destinations. */
export function safeReturnTo(raw: string | null | undefined, fallback = '/workspaces'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback
  return raw
}
