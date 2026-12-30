import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { AuthBanner, AuthField, FieldGroup, SubmitPill } from '../components/auth-fields.tsx'
import { AuthLayout } from '../components/auth-shell.tsx'
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas/credentials.schema.ts'
import { forgotPassword, translateAuthError } from '../services/auth.service.ts'

export function ForgotPasswordForm() {
  const { t } = useTranslation()
  const schema = useMemo(() => forgotPasswordSchema(t), [t])
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ForgotPasswordValues) => forgotPassword(values.email),
  })

  if (mutation.isSuccess) {
    return (
      <div className="grid gap-5">
        <AuthBanner tone="success">{t('auth.forgotPassword.sentBanner')}</AuthBanner>
        <Link
          to="/login"
          className="text-center text-sm font-semibold text-[var(--kd-accent)] underline-offset-4 no-underline hover:underline"
        >
          {t('auth.actions.backToSignIn')}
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
        <FieldGroup>
          <AuthField
            id="forgot-email"
            label={t('auth.fields.email')}
            icon="mail"
            type="email"
            autoComplete="email"
            placeholder={t('auth.fields.emailPlaceholder')}
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
        </FieldGroup>

        <SubmitPill busy={mutation.isPending}>
          {mutation.isPending ? t('auth.forgotPassword.sending') : t('auth.forgotPassword.submit')}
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

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  return (
    <AuthLayout
      title={t('auth.pages.forgotPassword.title')}
      subtitle={t('auth.pages.forgotPassword.subtitle')}
    >
      <ForgotPasswordForm />
    </AuthLayout>
  )
}
