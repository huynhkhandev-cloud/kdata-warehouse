import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { AuthBanner } from '../components/auth-fields.tsx'
import { AuthLayout } from '../components/auth-shell.tsx'
import { translateAuthError, verifyEmail } from '../services/auth.service.ts'

export function VerifyEmailView() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const started = useRef(false)

  const mutation = useMutation({
    mutationFn: (rawToken: string) => verifyEmail(rawToken),
  })
  const { mutate } = mutation

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    mutate(token)
  }, [token, mutate])

  if (!token) {
    return (
      <div className="grid gap-4">
        <AuthBanner tone="error">{t('auth.verifyEmail.missingToken')}</AuthBanner>
        <Link
          to="/workspaces"
          className="text-center text-sm font-semibold text-[var(--kd-accent)] underline-offset-4 no-underline hover:underline"
        >
          {t('auth.actions.goToWorkspaces')}
        </Link>
      </div>
    )
  }

  if (mutation.isPending || mutation.isIdle) {
    return <AuthBanner tone="info">{t('auth.verifyEmail.verifying')}</AuthBanner>
  }

  if (mutation.isError) {
    return (
      <div className="grid gap-4">
        <AuthBanner tone="error">{translateAuthError(mutation.error, t)}</AuthBanner>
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
      <AuthBanner tone="success">{t('auth.verifyEmail.verifiedBanner')}</AuthBanner>
      <Link to="/workspaces" className="kd-submit-pill">
        {t('auth.verifyEmail.continueToKdata')}
      </Link>
    </div>
  )
}

export function VerifyEmailPage() {
  const { t } = useTranslation()
  return (
    <AuthLayout
      title={t('auth.pages.verifyEmail.title')}
      subtitle={t('auth.pages.verifyEmail.subtitle')}
    >
      <VerifyEmailView />
    </AuthLayout>
  )
}
