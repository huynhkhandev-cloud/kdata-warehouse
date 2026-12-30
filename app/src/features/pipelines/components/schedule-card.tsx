import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { readPlan, toCron, type Frequency, type SchedulePlan } from '../lib/schedule.ts'
import type { GraphSchedule } from '../types/pipeline.types.ts'
import { Picker } from './picker.tsx'

interface ScheduleCardProps {
  readonly schedule: GraphSchedule
  readonly enabled: boolean
  readonly busy: boolean
  readonly onSave: (schedule: GraphSchedule, enabled: boolean) => void
}

const FREQUENCIES: readonly Frequency[] = ['off', 'hourly', 'daily', 'weekly', 'monthly']
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0]
const ZONES = ['Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'UTC']

export function ScheduleCard({ schedule, enabled, busy, onSave }: ScheduleCardProps) {
  const { t } = useTranslation()
  const [plan, setPlan] = useState<SchedulePlan>(() => readPlan(schedule.cron, enabled))
  const [timezone, setTimezone] = useState(schedule.timezone)
  const [catchUp, setCatchUp] = useState(schedule.catch_up)

  const set = (next: Partial<SchedulePlan>) => setPlan((prev) => ({ ...prev, ...next }))
  const timed = ['daily', 'weekly', 'monthly'].includes(plan.frequency)
  const zones = ZONES.includes(timezone) ? ZONES : [...ZONES, timezone]
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i)

  return (
    <section className="pl-card pl-schedule">
      <h3>{t('pipelines.schedule.title')}</h3>
      <div className="pl-seg" role="group" aria-label={t('pipelines.schedule.title')}>
        {FREQUENCIES.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={plan.frequency === f}
            onClick={() => set({ frequency: f })}
          >
            {t(`pipelines.schedule.every.${f}`)}
          </button>
        ))}
      </div>
      {plan.frequency === 'custom' ? (
        <p className="pl-hint">{t('pipelines.schedule.custom')}</p>
      ) : null}
      {plan.frequency === 'weekly' ? (
        <div className="pl-chips" role="group" aria-label={t('pipelines.schedule.weekday')}>
          {WEEKDAYS.map((d) => (
            <button
              key={d}
              type="button"
              className="pl-chip"
              aria-pressed={plan.weekday === d}
              onClick={() => set({ weekday: d })}
            >
              {t(`pipelines.schedule.days.${d}`)}
            </button>
          ))}
        </div>
      ) : null}
      <div className="pl-schedule-fields">
        {plan.frequency === 'monthly' ? (
          <Picker
            label={t('pipelines.schedule.monthDay')}
            value={String(plan.monthDay)}
            options={range(1, 28).map((d) => ({ value: String(d), label: String(d) }))}
            placeholder=""
            emptyText=""
            onChange={(v) => set({ monthDay: Number(v) })}
          />
        ) : null}
        {timed ? (
          <Picker
            label={t('pipelines.schedule.hour')}
            value={String(plan.hour)}
            options={range(0, 23).map((h) => ({
              value: String(h),
              label: `${String(h).padStart(2, '0')}:00`,
            }))}
            placeholder=""
            emptyText=""
            onChange={(v) => set({ hour: Number(v) })}
          />
        ) : null}
        {plan.frequency !== 'off' ? (
          <Picker
            label={t('pipelines.schedule.timezone')}
            value={timezone}
            options={zones.map((z) => ({
              value: z,
              label: t(`pipelines.schedule.zones.${z}`, { defaultValue: z }),
            }))}
            placeholder=""
            emptyText=""
            onChange={setTimezone}
          />
        ) : null}
      </div>
      {plan.frequency !== 'off' ? (
        <label className="pl-switch">
          <input
            type="checkbox"
            checked={catchUp !== 'none'}
            onChange={(e) => setCatchUp(e.target.checked ? 'latest_only' : 'none')}
          />
          <span>{t('pipelines.schedule.catchUp')}</span>
        </label>
      ) : null}
      <button
        type="button"
        className="pl-btn"
        disabled={busy}
        onClick={() =>
          onSave(
            { ...schedule, cron: toCron(plan), timezone, catch_up: catchUp },
            plan.frequency !== 'off',
          )
        }
      >
        {t('pipelines.schedule.save')}
      </button>
    </section>
  )
}
