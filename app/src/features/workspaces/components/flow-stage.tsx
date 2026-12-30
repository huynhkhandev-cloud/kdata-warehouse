import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import database from 'react-useanimations/lib/database'
import layout from 'react-useanimations/lib/layout'
import trendingUp from 'react-useanimations/lib/trendingUp'
import users from 'react-useanimations/lib/users'
import { Icon } from '../../../components/ui/icon.tsx'
import { Skeleton } from '../../../components/ui/skeleton.tsx'
import { useWarehouseGraph } from '../charts/use-warehouse-graph.ts'
import { useWorkspaceCounts } from '../hooks/use-workspace-counts.ts'

/** Motion language: one decelerating ease, 60ms stagger, travel <= 20px, spring on hover. */
const EASE = [0.22, 1, 0.36, 1] as const
const STAGGER = 0.06
const LIFT = { type: 'spring', stiffness: 320, damping: 24, mass: 0.4 } as const
const MAX_CHIPS = 3

function Count({ to }: { to: number | undefined }) {
  const reduce = useReducedMotion()
  const value = useMotionValue(0)
  const text = useTransform(value, (v) => String(Math.round(v)))
  useEffect(() => {
    if (to === undefined) return
    if (reduce) {
      value.set(to)
      return
    }
    const run = animate(value, to, { duration: 0.9, ease: EASE })
    return () => run.stop()
  }, [to, reduce, value])
  if (to === undefined) return <Skeleton width="1.4ch" height="0.8em" />
  return <motion.span>{text}</motion.span>
}

interface TileProps {
  to: string
  label: string
  count: number | undefined
  ok: boolean
  tone: 'blue' | 'teal' | 'amber' | 'sky'
  size: 'xl' | 'wide' | 'sm'
  icon: React.ReactNode
  chips: readonly string[]
  index: number
}

function Tile({ to, label, count, ok, tone, size, icon, chips, index }: TileProps) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={`bt bt-${size} ${ok ? '' : 'is-off'}`}
      initial={reduce ? false : { opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: EASE, delay: 0.18 + index * STAGGER }}
      whileHover={reduce ? undefined : { y: -4, transition: LIFT }}
      whileTap={reduce ? undefined : { scale: 0.98 }}
    >
      <Link to={to} className="bt-link lg">
        <span className={`bt-icon bt-tone-${tone}`}>{icon}</span>
        <span className="bt-num">
          <Count to={count} />
        </span>
        <span className="bt-label">{label}</span>
        {chips.length > 0 ? (
          <span className="bt-chips">
            {chips.slice(0, MAX_CHIPS).map((c) => (
              <i key={c}>{c}</i>
            ))}
            {chips.length > MAX_CHIPS ? <i>+{chips.length - MAX_CHIPS}</i> : null}
          </span>
        ) : null}
        <span className="bt-go" aria-hidden>
          ↗
        </span>
      </Link>
    </motion.div>
  )
}

interface FlowStageProps {
  workspaceId: string
  name: string | undefined
}

/** Hero of the overview: a glass bento over a drifting colour wall, with the next step inside it. */
export function FlowStage({ workspaceId, name }: FlowStageProps) {
  const { t } = useTranslation()
  const reduce = useReducedMotion()
  const g = useWarehouseGraph(workspaceId)
  const counts = {
    datasets: g.datasets.length,
    metrics: g.metrics.length,
    dashboards: g.dashboards.length,
  }
  const live = !g.pending
  const { members } = useWorkspaceCounts(workspaceId)
  const oks = [counts.datasets > 0, counts.metrics > 0, counts.dashboards > 0, (members ?? 0) > 1]
  const steps = [
    { label: t('shell.step1'), to: '/app/sources' },
    { label: t('shell.step2'), to: '/app/metrics' },
    { label: t('shell.step3'), to: '/app/dashboards' },
    { label: t('shell.step4'), to: '/app/members' },
  ]
  const next = oks.findIndex((ok) => !ok)
  const done = oks.filter(Boolean).length
  const lead =
    live && counts.datasets === 0
      ? t('shell.stage.empty')
      : next === -1
        ? t('shell.stage.done')
        : t('shell.stage.flowing', {
            d: counts.datasets,
            m: counts.metrics,
            b: counts.dashboards,
          })
  const enter = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, ease: EASE, delay: i * STAGGER },
        }
  const num = (n: number) => (live ? n : undefined)

  return (
    <section className="stage" aria-labelledby="stage-title">
      <div className="wall" aria-hidden>
        <b className="blob b1" />
        <b className="blob b2" />
        <b className="blob b3" />
        <b className="blob b4" />
      </div>

      <div className="stage-copy">
        <motion.p className="stage-pill lg" {...enter(0)}>
          <span className="stage-dot" />
          {t('shell.overview')}
        </motion.p>
        <motion.h1 id="stage-title" className="stage-title" {...enter(1)}>
          {name ?? t('shell.workspace')}
        </motion.h1>
        <motion.p className="stage-lead" {...enter(2)}>
          {lead}
        </motion.p>
        <motion.div className="stage-actions" {...enter(3)}>
          {next === -1 ? null : (
            <Link to={steps[next]?.to ?? '/app'} className="stage-cta">
              <span className="stage-cta-k">{t('shell.stage.next')}</span>
              {steps[next]?.label}
              <span aria-hidden>→</span>
            </Link>
          )}
        </motion.div>
        <motion.div
          className="stage-steps"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={oks.length}
          aria-valuenow={done}
          aria-label={t('shell.stepsDone', { done, total: oks.length })}
          {...enter(4)}
        >
          {oks.map((ok, i) => (
            <motion.span
              key={steps[i]?.to}
              className={ok ? 'is-ok' : ''}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.4 + i * STAGGER }}
            />
          ))}
        </motion.div>
      </div>

      <div className="bento">
        <Tile
          to="/app/datasets"
          label={t('workspaces.tabs.datasets')}
          count={num(counts.datasets)}
          ok={oks[0] === true}
          tone="blue"
          size="xl"
          index={0}
          icon={<Icon animation={database} size={26} />}
          chips={g.datasets.map((d) => d.name)}
        />
        <Tile
          to="/app/metrics"
          label={t('workspaces.tabs.metrics')}
          count={num(counts.metrics)}
          ok={oks[1] === true}
          tone="teal"
          size="wide"
          index={1}
          icon={<Icon animation={trendingUp} size={24} />}
          chips={g.metrics.map((m) => m.name)}
        />
        <Tile
          to="/app/dashboards"
          label={t('workspaces.tabs.dashboards')}
          count={num(counts.dashboards)}
          ok={oks[2] === true}
          tone="amber"
          size="sm"
          index={2}
          icon={<Icon animation={layout} size={22} />}
          chips={[]}
        />
        <Tile
          to="/app/members"
          label={t('workspaces.tabs.members')}
          count={members}
          ok={oks[3] === true}
          tone="sky"
          size="sm"
          index={3}
          icon={<Icon animation={users} size={22} />}
          chips={[]}
        />
      </div>
    </section>
  )
}
