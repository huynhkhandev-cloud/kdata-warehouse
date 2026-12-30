import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useSession } from '../../../app/providers/session-provider.tsx'
import {
  AuthBanner,
  AuthField,
  FieldGroup,
  ProviderSection,
  SubmitPill,
} from '../components/auth-fields.tsx'
import { AuthLayout } from '../components/auth-shell.tsx'
import { loginSchema, safeReturnTo, type LoginValues } from '../schemas/credentials.schema.ts'
import { translateAuthError } from '../services/auth.service.ts'

const OAUTH_ERROR_KEYS: Record<string, string> = {
  provider_cancelled: 'auth.oauthErrors.providerCancelled',
  email_already_used: 'auth.oauthErrors.emailAlreadyUsed',
  email_unverified: 'auth.oauthErrors.emailUnverified',
  account_inactive: 'auth.oauthErrors.accountInactive',
  not_configured: 'auth.oauthErrors.notConfigured',
}

export function LoginForm() {
  const { t } = useTranslation()
  const { signIn } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const returnTo = safeReturnTo(params.get('next') ?? params.get('returnTo'))
  const registered = params.get('registered') === '1'
  const urlError = params.get('error')
  const urlErrorKey = urlError ? OAUTH_ERROR_KEYS[urlError] : undefined

  const schema = useMemo(() => loginSchema(t), [t])
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: params.get('email') ?? '',
      password: '',
    },
  })

  const mutation = useMutation({
    mutationFn: (values: LoginValues) => signIn(values.email, values.password),
    onSuccess: () => {
      void navigate(returnTo, { replace: true })
    },
  })

  const { errors } = form.formState

  return (
    <div className="grid gap-5">
      {registered ? <AuthBanner tone="success">{t('auth.registered')}</AuthBanner> : null}
      {urlErrorKey ? <AuthBanner tone="warning">{t(urlErrorKey)}</AuthBanner> : null}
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
            id="login-email"
            label={t('auth.fields.email')}
            icon="mail"
            type="email"
            autoComplete="email"
            placeholder={t('auth.fields.emailPlaceholder')}
            error={errors.email?.message}
            {...form.register('email')}
          />

          <AuthField
            id="login-password"
            label={t('auth.fields.password')}
            icon="lock"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...form.register('password')}
          />
        </FieldGroup>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-[var(--kd-text-muted)] underline-offset-4 no-underline transition-colors hover:text-[var(--kd-accent)] hover:underline"
          >
            {t('auth.login.forgotPassword')}
          </Link>
        </div>

        <SubmitPill busy={mutation.isPending}>
          {mutation.isPending ? t('auth.signingIn') : t('auth.signIn')}
        </SubmitPill>
      </form>

      <ProviderSection returnTo={returnTo} />
    </div>
  )
}

export function LoginPage() {
  const { t } = useTranslation()
  return (
    <AuthLayout title={t('auth.pages.login.title')} subtitle={t('auth.pages.login.subtitle')}>
      <LoginForm />
    </AuthLayout>
  )
}
