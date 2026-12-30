import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { AuthBanner, AuthField, FieldGroup, SubmitPill } from '../components/auth-fields.tsx'
import { AuthLayout } from '../components/auth-shell.tsx'
import {
  MIN_PASSWORD_LENGTH,
  resetPasswordSchema,
  type ResetPasswordValues,
} from '../schemas/credentials.schema.ts'
import { resetPassword, translateAuthError } from '../services/auth.service.ts'

export function ResetPasswordForm() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''

  const schema = useMemo(() => resetPasswordSchema(t), [t])
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { token, password: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ResetPasswordValues) => resetPassword(values.token, values.password),
  })

  if (mutation.isSuccess) {
    return (
      <div className="grid gap-5">
        <AuthBanner tone="success">{t('auth.resetPassword.updatedBanner')}</AuthBanner>
        <Link to="/login" className="kd-submit-pill">
          {t('auth.resetPassword.signInWithNew')}
        </Link>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="grid gap-4">
        <AuthBanner tone="error">{t('auth.resetPassword.missingToken')}</AuthBanner>
        <Link
          to="/forgot-password"
          className="text-center text-sm font-semibold text-[var(--kd-accent)] underline-offset-4 no-underline hover:underline"
        >
          {t('auth.resetPassword.requestNewLink')}
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-5">
      {mutation.error ? (
        <AuthBanner tone="error">{translateAuthError(mutation.error, t)}</AuthBanner>
      ) : null}

      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="grid gap-4"
        noValidate
      >
        <input type="hidden" {...form.register('token')} />
        <FieldGroup>
          <AuthField
            id="reset-new-password"
            label={t('auth.fields.newPassword')}
            icon="key"
            type="password"
            autoComplete="new-password"
            hint={t('auth.passwordHint', { count: MIN_PASSWORD_LENGTH })}
            error={form.formState.errors.password?.message}
            meter
            {...form.register('password')}
          />
        </FieldGroup>

        <SubmitPill busy={mutation.isPending}>
          {mutation.isPending ? t('auth.resetPassword.updating') : t('auth.resetPassword.submit')}
        </SubmitPill>
      </form>

      <Link
        to="/login"
        className="text-center text-sm font-medium text-[var(--kd-text-muted)] no-underline transition-colors hover:text-[var(--kd-text)]"
      >
        {t('auth.actions.backToSignIn')}
      </Link>
    </div>
  )
}

export function ResetPasswordPage() {
  const { t } = useTranslation()
  return (
    <AuthLayout
      title={t('auth.pages.resetPassword.title')}
      subtitle={t('auth.pages.resetPassword.subtitle')}
    >
      <ResetPasswordForm />
    </AuthLayout>
  )
}
