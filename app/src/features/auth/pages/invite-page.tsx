import { useMutation, useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useSession } from '../../../app/providers/session-provider.tsx'
import { AnimatedIcon } from '../../landing/components/animated-icon.tsx'
import { AuthBanner } from '../components/auth-fields.tsx'
import { AuthLayout } from '../components/auth-shell.tsx'
import {
  acceptInvitation,
  previewInvitation,
  translateAuthError,
} from '../services/auth.service.ts'

export function InviteAcceptView() {
  const { t } = useTranslation()
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const { status, user, signOut } = useSession()
  const reduce = useReducedMotion()

  const previewQuery = useQuery({
    queryKey: ['auth', 'invitation', token],
    queryFn: () => previewInvitation(token),
    enabled: Boolean(token),
    retry: false,
  })

  const acceptMutation = useMutation({
    mutationFn: () => acceptInvitation(token),
    onSuccess: (res) => {
      const target = res?.workspace_id ? `/workspaces/${res.workspace_id}` : '/workspaces'
      void navigate(target, { replace: true })
    },
  })

  if (status === 'loading' || previewQuery.isPending) {
    return <AuthBanner tone="info">{t('auth.invite.loading')}</AuthBanner>
  }

  if (previewQuery.isError || !previewQuery.data || previewQuery.data.expired) {
    return (
      <div className="grid justify-items-center gap-4 text-center">
        <span className="grid size-16 place-items-center rounded-3xl bg-[#dc2626]/14 text-[#dc2626]">
          <AnimatedIcon name="alertCircle" size={30} strokeColor="#dc2626" />
        </span>
        <p className="m-0 text-sm text-[var(--kd-text-muted)]">
          {t('auth.invite.invalidOrRevoked')}
        </p>
        <Link to="/login" className="kd-submit-pill">
          {t('auth.actions.backToSignIn')}
        </Link>
      </div>
    )
  }

  const inv = previewQuery.data
  const returnTo = encodeURIComponent(`/invite/${token}`)
  const emailMatches = user !== null && user.email.toLowerCase() === inv.email.toLowerCase()

  const steps = [
    { label: t('auth.invite.stepAccount'), done: Boolean(user) && emailMatches },
    { label: t('auth.invite.stepJoin'), done: acceptMutation.isSuccess },
  ]
  const currentStep = steps.findIndex((step) => !step.done)

  return (
    <div className="grid gap-4">
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 14, rotate: -1.5 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="overflow-hidden rounded-3xl border border-[var(--lg-edge)] bg-[var(--lg-tint-strong)] shadow-lg"
      >
        <div className="flex items-center gap-3 bg-gradient-to-br from-[#38bdf8] via-[#0d72e4] to-[#073b82] p-4 text-white">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-xl font-extrabold uppercase ring-1 ring-white/40"
          >
            {inv.workspace_name.charAt(0) || 'K'}
          </span>
          <div className="min-w-0">
            <p className="m-0 text-[11px] font-bold tracking-wider uppercase opacity-80">
              {t('auth.invite.workspaceLabel')}
            </p>
            <p className="m-0 truncate text-xl font-extrabold tracking-tight">
              {inv.workspace_name}
            </p>
          </div>
        </div>

        <dl className="m-0 grid divide-y divide-[var(--auth-line)] px-4">
          <div className="flex items-center gap-2 py-2.5 text-xs">
            <AnimatedIcon name="mail" size={15} />
            <dt className="text-[var(--kd-text-muted)]">{t('auth.invite.emailLabel')}</dt>
            <dd className="ml-auto min-w-0 truncate font-bold" title={inv.email}>
              {inv.email}
            </dd>
          </div>
          <div className="flex items-center gap-2 py-2.5 text-xs">
            <AnimatedIcon name="shield" size={15} />
            <dt className="text-[var(--kd-text-muted)]">{t('auth.invite.roleLabel')}</dt>
            <dd className="ml-auto font-bold capitalize">{inv.role}</dd>
          </div>
        </dl>
      </motion.section>

      <ol className="m-0 flex list-none items-center justify-center gap-2 p-0 text-xs font-bold">
        {steps.map((step, index) => (
          <li
            key={step.label}
            aria-current={index === currentStep ? 'step' : undefined}
            className="flex items-center gap-2"
          >
            {index > 0 ? (
              <span aria-hidden="true" className="h-px w-8 bg-[var(--auth-line)]" />
            ) : null}
            <span
              className={`grid size-6 place-items-center rounded-full text-[11px] ${
                step.done || index === currentStep
                  ? 'bg-[var(--kd-accent)] text-white'
                  : 'bg-[var(--kd-lg-track)] text-[var(--kd-text-muted)]'
              }`}
            >
              {index + 1}
            </span>
            <span className={index === currentStep ? '' : 'text-[var(--kd-text-muted)]'}>
              {step.label}
            </span>
          </li>
        ))}
      </ol>

      {acceptMutation.error ? (
        <AuthBanner tone="error">{translateAuthError(acceptMutation.error, t)}</AuthBanner>
      ) : null}

      {!user ? (
        <div className="grid gap-2.5 text-center">
          <Link
            to={`/signup?returnTo=${returnTo}`}
            state={{ email: inv.email }}
            className="kd-submit-pill"
          >
            <span>{t('auth.invite.createAccount')}</span>
            <AnimatedIcon name="arrowRight" size={18} strokeColor="#ffffff" />
          </Link>
          <p className="m-0 mt-0.5 text-xs text-[var(--kd-text-muted)]">
            {t('auth.invite.haveAccount')}
          </p>
          <Link to={`/login?returnTo=${returnTo}`} className="kd-provider-pill">
            {t('auth.invite.signInToAccept')}
          </Link>
        </div>
      ) : !emailMatches ? (
        <div className="grid gap-3">
          <AuthBanner tone="warning">
            {t('auth.invite.wrongEmail', {
              currentEmail: user.email,
              invitedEmail: inv.email,
            })}
          </AuthBanner>
          <button
            type="button"
            onClick={() => void signOut()}
            className="kd-provider-pill cursor-pointer"
          >
            <AnimatedIcon name="logOut" size={17} />
            <span>{t('auth.invite.signOutSwitch')}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={acceptMutation.isPending}
          onClick={() => acceptMutation.mutate()}
          className="kd-submit-pill"
        >
          <span>
            {acceptMutation.isPending
              ? t('auth.invite.joining')
              : t('auth.invite.joinWorkspace', { workspace: inv.workspace_name })}
          </span>
          <AnimatedIcon
            name={acceptMutation.isPending ? 'loading2' : 'arrowRight'}
            size={18}
            strokeColor="#ffffff"
            autoplay={acceptMutation.isPending}
            loop={acceptMutation.isPending}
          />
        </button>
      )}
    </div>
  )
}

export function InvitePage() {
  const { t } = useTranslation()
  return (
    <AuthLayout title={t('auth.pages.invite.title')} subtitle={t('auth.pages.invite.subtitle')}>
      <InviteAcceptView />
    </AuthLayout>
  )
}
