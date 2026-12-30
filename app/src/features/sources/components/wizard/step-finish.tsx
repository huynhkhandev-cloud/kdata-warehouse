import { useTranslation } from 'react-i18next'
import { AnimatedIcon } from '../../../landing/components/animated-icon.tsx'
import type { TableOutcome } from '../../lib/sync-tables.ts'
import { WizardNav } from './wizard-frame.tsx'

const SCHEDULES = ['manual', 'every_hour', 'daily_06', 'weekly_mon'] as const

interface StepScheduleProps {
  readonly name: string
  readonly onName: (name: string) => void
  readonly schedule: string
  readonly onSchedule: (schedule: string) => void
  readonly busy: boolean
  readonly onBack: () => void
  readonly onFinish: () => void
}

export function StepSchedule({
  name,
  onName,
  schedule,
  onSchedule,
  busy,
  onBack,
  onFinish,
}: StepScheduleProps) {
  const { t } = useTranslation()
  return (
    <>
      <fieldset className="wz-cards">
        <legend className="sr-only">{t('sources.wizard.schedulePreset')}</legend>
        {SCHEDULES.map((s) => (
          <label key={s}>
            <input
              type="radio"
              name="schedule"
              className="sr-only"
              checked={schedule === s}
              onChange={() => onSchedule(s)}
            />
            <span>{t(`sources.wizard.schedules.${s}`)}</span>
          </label>
        ))}
      </fieldset>
      <div className="wz-group">
        <label className="wz-row">
          <span>{t('sources.wizard.sourceName')}</span>
          <input value={name} onChange={(e) => onName(e.target.value)} />
        </label>
      </div>
      <WizardNav
        onBack={onBack}
        onNext={onFinish}
        nextDisabled={busy}
        nextLabel={t(busy ? 'sources.wizard.map.loading' : 'sources.wizard.finish')}
      />
    </>
  )
}

interface StepDoneProps {
  readonly name: string
  readonly outcomes: readonly TableOutcome[]
  readonly onClose: () => void
}

export function StepDone({ name, outcomes, onClose }: StepDoneProps) {
  const { t, i18n } = useTranslation()
  const fmt = new Intl.NumberFormat(i18n.language)
  const loaded = outcomes.flatMap((o) => (o.result ? [o.result] : []))
  const newColumns = loaded.flatMap((r) => r.new_columns)
  return (
    <div className="wz-done">
      <span className="wz-check">
        <AnimatedIcon name="checkCircle" size={34} strokeColor="#ffffff" />
      </span>
      <p>{t('sources.wizard.doneBody', { name })}</p>
      <p>
        <strong>
          {t('sources.wizard.map.result', {
            loaded: fmt.format(loaded.reduce((sum, r) => sum + r.rows_loaded, 0)),
            rejected: fmt.format(loaded.reduce((sum, r) => sum + r.rows_rejected, 0)),
          })}
        </strong>
      </p>
      {outcomes.length > 1 ? (
        <ul className="wz-group wz-scroll wz-outcomes">
          {outcomes.map((o) => (
            <li key={o.id} className="wz-choice">
              <span>{o.name}</span>
              <small data-tone={o.result ? 'good' : 'bad'}>
                {o.result
                  ? t('sources.wizard.load.rows', { rows: fmt.format(o.result.rows_loaded) })
                  : t('sources.wizard.load.failed')}
              </small>
            </li>
          ))}
        </ul>
      ) : null}
      {loaded.length < outcomes.length ? (
        <p className="wz-hint">{t('sources.wizard.load.failedHint')}</p>
      ) : null}
      {newColumns.length > 0 ? (
        <div role="status" className="wz-note" data-tone="warn">
          <strong>{t('sources.wizard.drift.title')}</strong>
          <br />
          {t('sources.wizard.drift.body', { columns: newColumns.join(', ') })}
        </div>
      ) : null}
      <button type="button" className="src-stage-go" onClick={onClose}>
        {t('sources.wizard.backToList')}
      </button>
    </div>
  )
}
