import { type ChangeEvent, type ComponentProps, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatedIcon, type UseIconName } from '../../landing/components/animated-icon.tsx'
import { passwordStrength } from '../schemas/credentials.schema.ts'
import {
  OAUTH_PROVIDER_LABELS,
  oauthStartUrl,
  type OAuthProvider,
} from '../services/auth.service.ts'

const METER_STEPS = 4
const METER_COLORS = ['#dc2626', '#ea580c', '#d97706', '#059669'] as const
const OIDC_PROVIDERS: readonly OAuthProvider[] = ['google', 'kauth']

export function FieldGroup({ children }: { children: ReactNode }) {
  return <div className="kd-field-group">{children}</div>
}

export type AuthFieldProps = ComponentProps<'input'> & {
  id: string
  label: string
  icon: UseIconName
  hint?: string
  error?: string
  meter?: boolean
}

export function AuthField({
  id,
  label,
  icon,
  hint,
  error,
  meter,
  type = 'text',
  placeholder,
  onChange,
  ...input
}: AuthFieldProps) {
  const { t } = useTranslation()
  const [revealed, setRevealed] = useState(false)
  const [score, setScore] = useState(0)
  const secret = type === 'password'
  const note = error ?? hint

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event)
    if (meter) {
      setScore(passwordStrength(event.currentTarget.value))
    }
  }

  return (
    <div className={`kd-field-row ${error ? 'has-error' : ''}`}>
      <span className="kd-field-icon">
        <AnimatedIcon name={icon} size={19} />
      </span>
      <div className="kd-field-box">
        <input
          {...input}
          id={id}
          type={secret && revealed ? 'text' : type}
          placeholder={placeholder ?? ' '}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          onChange={handleChange}
        />
        <label htmlFor={id}>{label}</label>
      </div>
      {secret ? (
        <button
          type="button"
          className="kd-field-reveal"
          onClick={() => setRevealed((current) => !current)}
          aria-pressed={revealed}
          aria-label={t(revealed ? 'auth.reveal.hide' : 'auth.reveal.show')}
        >
          <AnimatedIcon name="visibility" size={18} active={revealed} />
        </button>
      ) : null}
      {meter ? (
        <div className="kd-field-meter" data-score={score} aria-hidden="true">
          {Array.from({ length: METER_STEPS }, (_, step) => (
            <span
              key={step}
              style={step < score ? { background: METER_COLORS[score - 1] } : undefined}
            />
          ))}
        </div>
      ) : null}
      {note ? (
        <p id={`${id}-note`} className="kd-field-note">
          {note}
        </p>
      ) : null}
    </div>
  )
}

export function SubmitPill({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={busy} className="kd-submit-pill">
      <span>{children}</span>
      {busy ? (
        <AnimatedIcon name="loading2" size={20} strokeColor="#ffffff" autoplay loop />
      ) : (
        <span className="kd-submit-arrow">
          <AnimatedIcon name="arrowRight" size={20} strokeColor="#ffffff" />
        </span>
      )}
    </button>
  )
}

const BANNER_ICON: Record<'info' | 'success' | 'warning' | 'error', UseIconName> = {
  info: 'info',
  success: 'checkCircle',
  warning: 'alertTriangle',
  error: 'alertCircle',
}

export function AuthBanner({
  tone,
  children,
}: {
  tone: 'info' | 'success' | 'warning' | 'error'
  children: ReactNode
}) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} data-tone={tone} className="kd-auth-banner">
      <span className="mt-0.5 inline-flex shrink-0">
        <AnimatedIcon name={BANNER_ICON[tone]} size={18} />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

export function KauthMark({ className = 'size-5 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="14" fill="#09090b" />
      <rect
        x="5"
        y="5"
        width="54"
        height="54"
        rx="13"
        fill="none"
        stroke="#fff"
        strokeOpacity=".16"
        strokeWidth="1.5"
      />
      <path
        d="M23 19h5.6v11.6L39.2 19h6.8L34.4 31.4 46.8 45h-7L29.9 33.8 28.6 35.2V45H23V19z"
        fill="#fff"
      />
    </svg>
  )
}

export function ProviderButton({
  provider,
  returnTo,
}: {
  provider: OAuthProvider
  returnTo: string
}) {
  const { t } = useTranslation()
  const providerName = OAUTH_PROVIDER_LABELS[provider]
  const label = t('auth.login.continueWithProvider', { provider: providerName })

  return (
    <a href={oauthStartUrl(provider, returnTo)} aria-label={label} className="kd-provider-pill">
      {provider === 'google' ? <GoogleMark /> : <KauthMark />}
      <span>{providerName}</span>
    </a>
  )
}

export function ProviderSection({ returnTo }: { returnTo: string }) {
  const { t } = useTranslation()

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3 text-[11px] font-semibold tracking-wider text-[var(--kd-text-muted)] uppercase">
        <span className="h-px flex-1 bg-[var(--auth-line)]" />
        <span>{t('auth.login.orContinueWith')}</span>
        <span className="h-px flex-1 bg-[var(--auth-line)]" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {OIDC_PROVIDERS.map((provider) => (
          <ProviderButton key={provider} provider={provider} returnTo={returnTo} />
        ))}
      </div>
    </div>
  )
}
