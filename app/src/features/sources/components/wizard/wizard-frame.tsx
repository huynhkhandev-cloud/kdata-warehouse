import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AppIcon } from '../app-icon.tsx'

interface WizardFrameProps {
  readonly steps: readonly string[]
  readonly step: string
  readonly title: string
  readonly connectorId: string | null
  readonly busy: boolean
  readonly error: string | null
  readonly notice: string | null
  readonly wide: boolean
  readonly onClose: () => void
  readonly children: ReactNode
  readonly label?: string
  readonly closeLabel?: string
}

/** The sheet every step lives in: the chosen source feeding the warehouse, one question below. */
export function WizardFrame({
  steps,
  step,
  title,
  connectorId,
  busy,
  error,
  notice,
  wide,
  onClose,
  children,
  label,
  closeLabel,
}: WizardFrameProps) {
  const { t } = useTranslation()
  const reduce = useReducedMotion()
  const current = steps.indexOf(step)

  return (
    <section className="wz" data-wide={wide} aria-label={label ?? t('sources.wizard.title')}>
      <div className="wz-top">
        <ol className="wz-dots">
          {steps.map((s, i) => (
            <li key={s} data-done={i < current} aria-current={s === step ? 'step' : undefined}>
              <span className="sr-only">{t(`sources.wizard.steps.${s}`)}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="wz-close" onClick={onClose}>
          {closeLabel ?? t('sources.wizard.cancel')}
        </button>
      </div>

      {connectorId ? (
        <div className="wz-pair" data-busy={busy} aria-hidden="true">
          <AppIcon id={connectorId} />
          <div className="src-stage-beam">
            <i />
            <i />
            <i />
          </div>
          <img src="/favicon.svg" alt="" />
        </div>
      ) : null}

      <motion.div
        key={step}
        className="wz-body"
        initial={reduce ? false : { opacity: 0, y: 12, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <h2>{title}</h2>
        {error ? (
          <div role="alert" className="wz-note" data-tone="bad">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="wz-note" data-tone="good">
            {notice}
          </div>
        ) : null}
        {children}
      </motion.div>
    </section>
  )
}

interface WizardNavProps {
  readonly onBack: () => void
  readonly nextLabel: string
  readonly nextDisabled?: boolean
  /** Omit when the surrounding form handles the submit. */
  readonly onNext?: () => void
}

export function WizardNav({ onBack, nextLabel, nextDisabled, onNext }: WizardNavProps) {
  const { t } = useTranslation()
  return (
    <div className="wz-nav">
      <button type="button" className="wz-back" onClick={onBack}>
        {t('sources.wizard.back')}
      </button>
      <button
        type={onNext ? 'button' : 'submit'}
        className="src-stage-go"
        disabled={nextDisabled}
        onClick={onNext}
      >
        {nextLabel}
      </button>
    </div>
  )
}
