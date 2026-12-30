export type Frequency = 'off' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'custom'

export interface SchedulePlan {
  readonly frequency: Frequency
  readonly hour: number
  readonly weekday: number
  readonly monthDay: number
  /** The expression as saved, kept when it matches none of the friendly choices. */
  readonly cron: string
}

const NUMBER = /^\d{1,2}$/

export function readPlan(cron: string, enabled: boolean): SchedulePlan {
  const base = { hour: 6, weekday: 1, monthDay: 1, cron }
  const [minute = '', hour = '', day = '', month = '', weekday = ''] = cron.trim().split(/\s+/)
  const at = NUMBER.test(hour) ? Number(hour) : base.hour
  const known = ((): SchedulePlan => {
    if (minute === '0' && month === '*') {
      if (hour === '*' && day === '*' && weekday === '*') return { ...base, frequency: 'hourly' }
      if (NUMBER.test(hour)) {
        if (day === '*' && weekday === '*') return { ...base, hour: at, frequency: 'daily' }
        if (day === '*' && NUMBER.test(weekday)) {
          return { ...base, hour: at, weekday: Number(weekday) % 7, frequency: 'weekly' }
        }
        if (NUMBER.test(day) && weekday === '*') {
          return { ...base, hour: at, monthDay: Number(day), frequency: 'monthly' }
        }
      }
    }
    return { ...base, frequency: 'custom' }
  })()
  return enabled ? known : { ...known, frequency: 'off' }
}

export function toCron(plan: SchedulePlan): string {
  switch (plan.frequency) {
    case 'hourly':
      return '0 * * * *'
    case 'daily':
      return `0 ${plan.hour} * * *`
    case 'weekly':
      return `0 ${plan.hour} * * ${plan.weekday}`
    case 'monthly':
      return `0 ${plan.hour} ${plan.monthDay} * *`
    default:
      return plan.cron
  }
}
