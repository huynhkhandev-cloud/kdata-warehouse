import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useSession } from '../../../app/providers/session-provider.tsx'
import {
  AuthBanner,
  AuthField,
  FieldGroup,
  ProviderSection,
  SubmitPill,
} from '../components/auth-fields.tsx'
import { AuthLayout } from '../components/auth-shell.tsx'
import {
  MIN_PASSWORD_LENGTH,
  safeReturnTo,
  signupSchema,
  type SignupValues,
} from '../schemas/credentials.schema.ts'
import { register, translateAuthError } from '../services/auth.service.ts'

export function SignupForm() {
  const { t } = useTranslation()
  const { signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()

  const invitedEmail =
    (location.state as { email?: string } | null)?.email ?? params.get('email') ?? ''
  const returnTo = safeReturnTo(params.get('next') ?? params.get('returnTo'))

  const schema = useMemo(() => signupSchema(t), [t])
  const form = useForm<SignupValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      displayName: '',
      email: invitedEmail,
      password: '',
    },
  })

  const mutation = useMutation({
    mutationFn: async (values: SignupValues) => {
      await register(values.email, values.password, values.displayName)
      try {
        await signIn(values.email, values.password)
        return 'signed-in' as const
      } catch {
        return 'registered-only' as const
      }
    },
    onSuccess: (outcome, values) => {
      if (outcome === 'signed-in') {
        void navigate(returnTo, { replace: true })
        return
      }
      void navigate(`/login?registered=1&email=${encodeURIComponent(values.email)}`, {
        replace: true,
      })
    },
  })

  const { errors } = form.formState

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
            id="signup-display-name"
            label={t('auth.fields.displayName')}
            icon="user"
            type="text"
            autoComplete="name"
            placeholder={t('auth.fields.displayNamePlaceholder')}
            error={errors.displayName?.message}
            {...form.register('displayName')}
          />

          <AuthField
            id="signup-email"
            label={t('auth.fields.email')}
            icon="mail"
            type="email"
            autoComplete="email"
            placeholder={t('auth.fields.emailPlaceholder')}
            error={errors.email?.message}
            {...form.register('email')}
          />

          <AuthField
            id="signup-password"
            label={t('auth.fields.password')}
            icon="lock"
            type="password"
            autoComplete="new-password"
            hint={t('auth.passwordHint', { count: MIN_PASSWORD_LENGTH })}
            error={errors.password?.message}
            meter
            {...form.register('password')}
          />
        </FieldGroup>

        <SubmitPill busy={mutation.isPending}>
          {mutation.isPending ? t('auth.signingUp') : t('auth.signUp')}
        </SubmitPill>
      </form>

      <ProviderSection returnTo={returnTo} />
    </div>
  )
}

export function SignupPage() {
  const { t } = useTranslation()
  return (
    <AuthLayout title={t('auth.pages.signup.title')} subtitle={t('auth.pages.signup.subtitle')}>
      <SignupForm />
    </AuthLayout>
  )
}
