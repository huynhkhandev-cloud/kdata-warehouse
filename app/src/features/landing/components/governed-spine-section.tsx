import { animate } from 'animejs'
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { LandingDictionary } from '../i18n/landing-copy.ts'
import { AnimatedIcon, type UseIconName } from './animated-icon.tsx'
import { PipelineBlueprintCanvas } from './pipeline-blueprint-canvas.tsx'

export interface GovernedSpineSectionProps {
  copy: LandingDictionary['pipeline']
}

const STAGE_ICONS: readonly UseIconName[] = [
  'database',
  'layers',
  'filter',
  'gitMerge',
  'activity',
] as const

export function GovernedSpineSection({ copy }: GovernedSpineSectionProps) {
  const prefersReducedMotion = useReducedMotion()
  const scrollTrackRef = useRef<HTMLDivElement | null>(null)
  const metricValueRef = useRef<HTMLSpanElement | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [scrollFraction, setScrollFraction] = useState(0.2)
  const [buildSeed, setBuildSeed] = useState(0)

  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ['start start', 'end end'],
  })

  // Interactive scroll-driven pipeline stage progression inside the locked sticky viewport
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest))
    setScrollFraction(Math.max(0.2, clamped))
    const count = copy.stages.length
    const nextIdx = Math.min(count - 1, Math.floor(clamped * count))
    setActiveIndex(nextIdx)
  })

  const activeStage = copy.stages[activeIndex] ?? copy.stages[0]!
  const activeIconName = STAGE_ICONS[activeIndex] ?? 'database'

  // Anime.js smooth counter tweening when stage metric target updates
  useEffect(() => {
    const el = metricValueRef.current
    if (!el) return
    if (prefersReducedMotion) {
      el.textContent = `${activeStage.metricTarget}${activeStage.metricSuffix}`
      return
    }
    const counter = { val: 0 }
    const anim = animate(counter, {
      val: activeStage.metricTarget,
      duration: 620,
      ease: 'outCubic',
      onUpdate: () => {
        if (metricValueRef.current) {
          metricValueRef.current.textContent = `${Math.round(counter.val)}${activeStage.metricSuffix}`
        }
      },
    })
    return () => {
      anim.revert()
    }
  }, [activeStage.id, activeStage.metricSuffix, activeStage.metricTarget, prefersReducedMotion])

  return (
    <section
      id="pipeline"
      ref={scrollTrackRef}
      aria-labelledby="spine-heading"
      className="relative lg:h-[250dvh]"
    >
      {/* Desktop scroll-snap waypoints inside the sticky scroll-scrub track */}
      <div aria-hidden="true" className="pointer-events-none hidden lg:block">
        <div className="absolute top-0 h-px w-full lg:snap-start" />
        <div className="absolute top-[82dvh] h-px w-full lg:snap-start" />
        <div className="absolute top-[164dvh] h-px w-full lg:snap-start" />
      </div>

      {/* Viewport-locked sticky frame on desktop, responsive vertical layout on < 1024px */}
      <div className="flex min-h-[100dvh] w-full flex-col justify-center px-4 py-20 sm:px-6 lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-hidden lg:px-10 lg:py-16">
        <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-5">
          {/* Header Row + Rebuild Pipeline Anime.js Trigger */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="mb-2 text-[10.5px] font-semibold tracking-[0.22em] text-[var(--kd-accent)] uppercase">
                {copy.eyebrow}
              </p>
              <h2
                id="spine-heading"
                className="m-0 max-w-[24ch] text-2xl leading-[1.12] font-light tracking-[-0.025em] text-[var(--kd-text)] sm:text-4xl xl:text-[42px]"
              >
                {copy.heading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Scroll-linked assembly progress meter */}
              <div className="kd-floating-island hidden items-center gap-3 rounded-full px-4 py-2 sm:inline-flex">
                <span className="text-[11px] font-medium text-[var(--kd-text-muted)]">
                  {copy.scrollHint}
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--kd-divider)]">
                  <div
                    className="h-full origin-left rounded-full bg-[var(--kd-accent)] transition-transform duration-150 ease-out"
                    style={{ transform: `scaleX(${scrollFraction})` }}
                  />
                </div>
              </div>

              <AnimatedIcon
                name="refresh"
                size={18}
                interaction="hover-replay"
                renderWrapper={(eventProps, iconNode) => (
                  <button
                    type="button"
                    {...eventProps}
                    onClick={(e) => {
                      eventProps.onClick(e)
                      setBuildSeed((s) => s + 1)
                    }}
                    className="kd-floating-island inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[var(--kd-text)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    {iconNode}
                    <span>{copy.rebuildBtn}</span>
                  </button>
                )}
              />
            </div>
          </div>

          {/* Interactive 5-Stage Pill Tabs */}
          <div role="tablist" aria-label={copy.eyebrow} className="flex gap-2 overflow-x-auto pb-1">
            {copy.stages.map((stage, idx) => {
              const selected = idx === activeIndex
              return (
                <button
                  key={stage.id}
                  role="tab"
                  type="button"
                  aria-label={`${stage.step} ${stage.badge}`}
                  aria-selected={selected}
                  onClick={() => setActiveIndex(idx)}
                  className={
                    selected
                      ? 'relative shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-white transition-colors sm:text-sm'
                      : 'kd-floating-island relative shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-medium text-[var(--kd-text-muted)] transition-colors hover:text-[var(--kd-text)] sm:text-sm'
                  }
                >
                  {selected ? (
                    <motion.span
                      layoutId="kd-pipeline-stage-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 340, damping: 28 }
                      }
                      className="absolute inset-0 rounded-full bg-[var(--kd-accent)] shadow-[0_10px_24px_-8px_var(--kd-accent-glow)]"
                    />
                  ) : null}
                  <span className="relative z-10 flex items-center gap-2">
                    <span
                      className={selected ? 'text-[11px] text-white/80' : 'text-[11px] opacity-70'}
                    >
                      {stage.step}
                    </span>
                    <span>{stage.badge}</span>
                  </span>
                </button>
              )
            })}
          </div>

          {/* Main Grid: Anime.js SVG Pipeline Construction Schematic (8-col) + Stage Inspector (4-col) */}
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <PipelineBlueprintCanvas
                stages={copy.stages}
                sources={copy.sources}
                outputs={copy.outputs}
                activeIndex={activeIndex}
                buildSeed={buildSeed}
                onSelectStage={setActiveIndex}
              />
            </div>

            {/* Double-Bezel Stage Inspector Card */}
            <div className="kd-bezel-shell flex lg:col-span-4">
              <motion.div
                key={activeStage.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
                className="kd-bezel-core flex w-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--kd-accent-soft)] text-[var(--kd-accent)]">
                      <AnimatedIcon name={activeIconName} size={22} interaction="loop" />
                    </span>
                    <span className="rounded-full border border-[var(--kd-divider)] px-3 py-1 text-[11px] font-semibold text-[var(--kd-accent)]">
                      {activeStage.step} · {activeStage.subtitle}
                    </span>
                  </div>

                  <h3 className="mt-5 mb-2 text-xl leading-snug font-semibold tracking-tight text-[var(--kd-text)]">
                    {activeStage.title}
                  </h3>
                  <p className="m-0 text-sm leading-relaxed text-[var(--kd-text-muted)]">
                    {activeStage.summary}
                  </p>
                </div>

                <div className="mt-5 flex flex-col gap-3">
                  <div className="flex items-baseline justify-between rounded-2xl border border-[var(--kd-divider)] bg-[var(--kd-accent-soft)] px-4 py-3">
                    <span className="text-xs font-medium text-[var(--kd-text-muted)]">
                      {activeStage.metricLabel}
                    </span>
                    <span
                      ref={metricValueRef}
                      className="text-2xl font-semibold tracking-tight text-[var(--kd-accent)] tabular-nums"
                    >
                      {activeStage.metricTarget}
                      {activeStage.metricSuffix}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-[var(--kd-divider)] px-4 py-3">
                    <p className="m-0 text-[11px] font-semibold text-[var(--kd-accent)] uppercase tracking-[0.12em]">
                      {copy.contractTitle}
                    </p>
                    <p className="mt-1 mb-0 text-xs leading-relaxed text-[var(--kd-text)]">
                      {activeStage.contract}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
