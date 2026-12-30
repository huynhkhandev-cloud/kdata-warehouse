import { type MotionValue, motion, useReducedMotion, useTransform } from 'motion/react'
import { type ReactNode, type RefObject, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatedIcon, type UseIconName } from '../../landing/components/animated-icon.tsx'

const CLOCK_TICK_MS = 15_000

export interface DeskPointer {
  x: MotionValue<number>
  y: MotionValue<number>
}

function partOfDay(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour < 12) return 'morning'
  return hour < 18 ? 'afternoon' : 'evening'
}

/** Lock-screen date, tabular gradient clock, and time-of-day greeting. */
export function DeskClock() {
  const { t, i18n } = useTranslation()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), CLOCK_TICK_MS)
    return () => window.clearInterval(timer)
  }, [])

  const locale = i18n.language.toLowerCase().startsWith('en') ? 'en-GB' : 'vi-VN'

  return (
    <div>
      <p className="m-0 text-sm font-semibold text-[var(--kd-text-muted)] capitalize">
        {now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
      <p className="kd-desk-time m-0 text-7xl leading-none font-extrabold tracking-tighter tabular-nums xl:text-8xl">
        {now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
      </p>
      <p className="mt-3 mb-0.5 text-lg font-bold text-[var(--kd-text)]">
        {t(`auth.desk.greeting.${partOfDay(now.getHours())}`)}
      </p>
      <p className="m-0 text-sm text-[var(--kd-text-muted)]">{t('auth.desk.waiting')}</p>
    </div>
  )
}

interface FloatingProps {
  pointer: DeskPointer
  bounds: RefObject<HTMLDivElement | null>
  depth: number
  tilt: number
  className: string
  children: ReactNode
}

/** Draggable pointer-parallax widget floating on the lock-screen desk. */
export function Floating({ pointer, bounds, depth, tilt, className, children }: FloatingProps) {
  const reduce = useReducedMotion()
  const x = useTransform(pointer.x, (value) => (reduce ? 0 : value * depth))
  const y = useTransform(pointer.y, (value) => (reduce ? 0 : value * depth))

  return (
    <motion.div style={{ x, y }} className={`kd-desk-widget absolute hidden lg:block ${className}`}>
      <motion.div
        drag
        dragConstraints={bounds}
        dragElastic={0.18}
        initial={reduce ? false : { opacity: 0, scale: 0.5, rotate: tilt * 3 }}
        animate={{ opacity: 1, scale: 1, rotate: tilt }}
        whileHover={{ scale: 1.04 }}
        whileDrag={{ scale: 1.1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="cursor-grab select-none active:cursor-grabbing"
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

const NOTES: Record<'lineage' | 'quality' | 'aiDraft', { icon: UseIconName; tile: string }> = {
  lineage: { icon: 'checkCircle', tile: 'bg-[#059669]' },
  quality: { icon: 'shield', tile: 'bg-[#d97706]' },
  aiDraft: { icon: 'cpu', tile: 'bg-[#0d72e4]' },
}

export function DeskNoteCard({ id }: { id: keyof typeof NOTES }) {
  const { t } = useTranslation()
  const { icon, tile } = NOTES[id]

  return (
    <div className="kd-lg flex w-64 items-center gap-3 rounded-[22px] p-3.5">
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-[12px] text-white ${tile}`}
      >
        <AnimatedIcon name={icon} size={20} strokeColor="#ffffff" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-[var(--kd-text)]">
          {t(`auth.desk.notes.${id}.title`)}
        </span>
        <span className="block truncate text-xs text-[var(--kd-text-muted)]">
          {t(`auth.desk.notes.${id}.body`)}
        </span>
      </span>
    </div>
  )
}

/** Watch-style Medallion SLA telemetry ring on the lower-left desk. */
export function PipelineSlaRing() {
  const { t } = useTranslation()

  return (
    <div className="kd-lg grid w-44 justify-items-center gap-2 rounded-[28px] p-5 text-center">
      <div className="relative grid size-24 place-items-center">
        <svg viewBox="0 0 80 80" className="size-24 -rotate-90" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke="currentColor"
            strokeWidth="8.5"
            className="opacity-12"
          />
          <motion.circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke="var(--kd-accent)"
            strokeWidth="8.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 0.94 }}
            transition={{ duration: 1.6, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <span className="absolute text-sm font-extrabold tracking-tight tabular-nums text-[var(--kd-text)]">
          99.4%
        </span>
      </div>
      <p className="m-0 text-sm font-bold text-[var(--kd-text)]">{t('auth.desk.sla.title')}</p>
      <p className="m-0 text-xs text-[var(--kd-text-muted)]">{t('auth.desk.sla.body')}</p>
    </div>
  )
}
