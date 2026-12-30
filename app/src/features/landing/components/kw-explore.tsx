import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { memo, useMemo, useRef, useState } from 'react'
import type { KwCopy } from '../i18n/kworks-copy.ts'
import { Ground, IsoDefs, Planter, xy } from './iso.tsx'
import {
  DashTower,
  DataHall,
  Gate,
  MetricLab,
  QuotaTank,
  Vault,
  WorkspaceBlocks,
} from './kw-buildings.tsx'
import { Drone, Packet, Road, Sky, Van } from './kw-campus.tsx'
import { EcoDistrict } from './kw-eco.tsx'

const EASE = [0.16, 1, 0.3, 1] as const
const VIEW_W = 1000
const VIEW_H = 640
const SCREEN_X = 580
const SCREEN_Y = 290
const ZOOM = 1.55
const OVERVIEW_ZOOM = 0.52
const VH_PER_STOP = 85

interface Spot {
  readonly x: number
  readonly y: number
  readonly top: number
}

/** Building footprints in world units, one per exploration stop. */
const SPOTS: readonly Spot[] = [
  { x: 0, y: 0, top: 2.6 },
  { x: 4.4, y: 0, top: 2.6 },
  { x: 8.8, y: 0, top: 2.2 },
  { x: 13.2, y: 0, top: 3.8 },
  { x: 0.2, y: 5.2, top: 2.2 },
  { x: 4.4, y: 5.2, top: 2.8 },
  { x: 8.8, y: 5.2, top: 2.4 },
]

interface Stop {
  /** Index into SPOTS, or -1 for the whole-campus view. */
  spot: number
  eyebrow: string
  title: string
  body?: string
}

const ECO = 7
const ECO_X = 0.6
const ECO_Y = 11.4

function buildStops(copy: KwCopy): readonly Stop[] {
  const total = copy.flow.steps.length
  const flow = copy.flow.steps.map<Stop>((step, index) => ({
    spot: index,
    eyebrow: `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')} · ${copy.flow.eyebrow}`,
    title: step.title,
    body: step.body,
  }))
  const extra = [2, 4, 5].map<Stop>((itemIndex, offset) => {
    const item = copy.features.items[itemIndex]!
    return {
      spot: total + offset,
      eyebrow: copy.features.eyebrow,
      title: item.title,
      body: item.body,
    }
  })
  return [
    { spot: -1, eyebrow: copy.flow.eyebrow, title: copy.flow.title },
    ...flow,
    ...extra,
    {
      spot: ECO,
      eyebrow: copy.ecosystem.eyebrow,
      title: copy.ecosystem.title,
      body: copy.ecosystem.body,
    },
    {
      spot: -1,
      eyebrow: copy.closing.secondary,
      title: copy.closing.title,
      body: copy.closing.body,
    },
  ]
}

function center(spot: Spot): [number, number] {
  return xy(spot.x + 1.4, spot.y + 1.4, 1.2)
}

const OVERVIEW: [number, number] = xy(8.2, 6.6, 0.5)

const ECO_CENTER = xy(ECO_X + 7.4, ECO_Y + 1.1, 0.8)

function cameraFor(stop: Stop): { x: number; y: number; k: number } {
  if (stop.spot === ECO) {
    const k = 0.95
    return { x: VIEW_W / 2 - k * ECO_CENTER[0], y: VIEW_H * 0.42 - k * ECO_CENTER[1], k }
  }
  if (stop.spot < 0) {
    return {
      x: VIEW_W / 2 - OVERVIEW_ZOOM * OVERVIEW[0],
      y: VIEW_H / 2 - OVERVIEW_ZOOM * OVERVIEW[1],
      k: OVERVIEW_ZOOM,
    }
  }
  const [cx, cy] = center(SPOTS[stop.spot]!)
  return { x: SCREEN_X - ZOOM * cx, y: SCREEN_Y - ZOOM * cy, k: ZOOM }
}

const MWorkspace = memo(WorkspaceBlocks)
const MHall = memo(DataHall)
const MLab = memo(MetricLab)
const MTower = memo(DashTower)
const MGate = memo(Gate)
const MTank = memo(QuotaTank)
const MVault = memo(Vault)

/** Everything that never changes between stops, drawn once. */
const Backdrop = memo(function Backdrop() {
  return (
    <>
      <IsoDefs />
      <Sky />
      <Ground x={-0.8} y={-0.8} w={18.2} d={15.4} />
      <Road x={-0.6} y={3.85} w={17.8} d={0.7} />
      <Road x={-0.6} y={9.9} w={17.8} d={0.7} />
      <Road x={12.4} y={-0.6} w={0.7} d={11.2} />
      {[0, 1, 2].map((index) => (
        <Packet key={index} x={-0.3} y={4.0} index={index} length={16} seconds={14} />
      ))}
      <Van x={12.55} y={-0.5} axis="y" length={9} seconds={12} />
      <Planter x={13.6} y={5.4} />
      <Planter x={-0.5} y={8.6} />
    </>
  )
})

interface WorldProps {
  activeSpot: number
  products: KwCopy['ecosystem']['products']
}

/** The whole campus in one drawing; the camera decides which part is seen. */
function World({ activeSpot, products }: WorldProps) {
  const state = (spot: number) => ({
    active: activeSpot === spot,
    dim: activeSpot >= 0 && activeSpot !== spot,
  })
  const onEco = activeSpot === ECO
  const target = SPOTS[Math.min(Math.max(activeSpot, 0), ECO - 1)]!
  const [dx, dy] = onEco
    ? xy(ECO_X + 7.4, ECO_Y + 1.1, 3.4)
    : activeSpot < 0
      ? xy(8.4, 4.2, 5.2)
      : xy(target.x + 1.4, target.y + 1.4, target.top + 0.8)

  return (
    <>
      <Backdrop />
      <MWorkspace x={SPOTS[0]!.x} y={SPOTS[0]!.y} {...state(0)} />
      <MHall x={SPOTS[1]!.x} y={SPOTS[1]!.y} {...state(1)} />
      <MLab x={SPOTS[2]!.x} y={SPOTS[2]!.y} {...state(2)} />
      <MTower x={SPOTS[3]!.x} y={SPOTS[3]!.y} {...state(3)} />
      <MGate x={SPOTS[4]!.x} y={SPOTS[4]!.y} {...state(4)} />
      <MTank x={SPOTS[5]!.x} y={SPOTS[5]!.y} {...state(5)} />
      <MVault x={SPOTS[6]!.x} y={SPOTS[6]!.y} {...state(6)} />
      <EcoDistrict products={products} x={ECO_X} y={ECO_Y} />
      <Drone x={dx} y={dy - 8} />
    </>
  )
}

interface ExploreProps {
  copy: KwCopy
  onStart: () => void
  onLogin: () => void
}

export function KwExplore({ copy, onStart, onLogin }: ExploreProps) {
  const reduce = useReducedMotion()
  const stops = useMemo(() => buildStops(copy), [copy])
  const last = stops.length - 1
  const section = useRef<HTMLElement>(null)
  const [index, setIndex] = useState(0)
  const { scrollYProgress: raw } = useScroll({
    target: section,
    offset: ['start start', 'end end'],
  })
  const scrollYProgress = useSpring(raw, { stiffness: 80, damping: 26, mass: 0.5 })

  const marks = stops.map((_, i) => i / last)
  const cams = stops.map(cameraFor)
  const x = useTransform(
    scrollYProgress,
    marks,
    cams.map((c) => c.x),
  )
  const y = useTransform(
    scrollYProgress,
    marks,
    cams.map((c) => c.y),
  )
  const k = useTransform(
    scrollYProgress,
    marks,
    cams.map((c) => c.k),
  )
  const transform = useTransform(
    [x, y, k],
    ([a, b, c]: number[]) => `translate(${a}px, ${b}px) scale(${c})`,
  )

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const next = Math.min(last, Math.max(0, Math.round(value * last)))
    setIndex((current) => (current === next ? current : next))
  })

  const stop = stops[reduce ? 0 : index]!
  const jump = (target: number) => {
    const el = section.current
    if (!el) return
    const range = el.offsetHeight - window.innerHeight
    window.scrollTo({
      top: el.offsetTop + (range * target) / last,
      behavior: reduce ? 'auto' : 'smooth',
    })
  }
  const anchorAt = (target: number) => `${(target / last) * 100}%`
  const overview = cameraFor(stops[0]!)

  return (
    <section
      id="flow"
      ref={section}
      aria-label={copy.flow.title}
      style={{ height: reduce ? 'auto' : `${stops.length * VH_PER_STOP + 100}dvh` }}
      className="relative"
    >
      <span
        id="features"
        aria-hidden="true"
        className="absolute w-px"
        style={{ top: anchorAt(5) }}
      />
      <span
        id="ecosystem"
        aria-hidden="true"
        className="absolute w-px"
        style={{ top: anchorAt(8) }}
      />
      <div className={reduce ? 'relative h-[70dvh]' : 'sticky top-0 h-dvh overflow-hidden'}>
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        >
          <motion.g
            className="kw-camera"
            style={
              reduce
                ? {
                    transform: `translate(${overview.x}px, ${overview.y}px) scale(${overview.k})`,
                    transformOrigin: '0 0',
                  }
                : { transform, transformOrigin: '0 0' }
            }
          >
            <World activeSpot={stop.spot} products={copy.ecosystem.products} />
          </motion.g>
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto flex max-w-6xl items-end justify-between gap-6 px-5 pb-8 sm:px-8 sm:pb-12">
          <AnimatePresence mode="wait">
            <motion.article
              key={index}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="kw-solid pointer-events-auto w-full max-w-md rounded-[28px] p-6"
            >
              <p className="kw-eyebrow">{stop.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
                {stop.title}
              </h2>
              {stop.body ? (
                <p className="mt-2 text-sm leading-relaxed text-pretty text-[var(--kw-muted)]">
                  {stop.body}
                </p>
              ) : null}
              {index === last ? (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={onStart} className="kw-cta">
                    {copy.closing.primary}
                  </button>
                  <button type="button" onClick={onLogin} className="kw-ghost">
                    {copy.closing.secondary}
                  </button>
                </div>
              ) : null}
            </motion.article>
          </AnimatePresence>

          <ol
            className="pointer-events-auto hidden shrink-0 flex-col gap-2 sm:flex"
            aria-label={copy.flow.title}
          >
            {stops.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-label={item.title}
                  aria-current={i === index}
                  onClick={() => jump(i)}
                  className={`block h-2.5 rounded-full transition-[width,background-color] duration-300 ${
                    i === index
                      ? 'w-7 bg-[var(--kw-cta)]'
                      : 'w-2.5 bg-[color-mix(in_srgb,var(--kw-text)_25%,transparent)]'
                  }`}
                />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
