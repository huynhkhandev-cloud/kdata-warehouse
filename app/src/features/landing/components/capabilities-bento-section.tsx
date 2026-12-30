import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { LandingDictionary } from '../i18n/landing-copy.ts'
import { AnimatedIcon, type UseIconName } from './animated-icon.tsx'
import { CobaltGlassOrb } from './cobalt-glass-orb.tsx'

export interface CapabilitiesBentoSectionProps {
  copy: LandingDictionary['capabilities']
}

const ENGINE_PILL_ICONS: readonly UseIconName[] = ['lock', 'shield', 'cpu'] as const

export function CapabilitiesBentoSection({ copy }: CapabilitiesBentoSectionProps) {
  const prefersReducedMotion = useReducedMotion()
  const [selectedMetricIdx, setSelectedMetricIdx] = useState(0)
  const activeMetric = copy.semanticMetrics[selectedMetricIdx] ?? copy.semanticMetrics[0]

  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="flex min-h-[100dvh] w-full flex-col justify-center px-4 py-20 sm:px-6 lg:h-[100dvh] lg:snap-start lg:overflow-hidden lg:px-10 lg:py-16"
    >
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-6">
        <div>
          <h2
            id="capabilities-heading"
            className="m-0 max-w-[22ch] text-2xl leading-[1.12] font-light tracking-[-0.025em] text-[var(--kd-text)] sm:text-4xl xl:text-[44px]"
          >
            {copy.heading}
          </h2>
          <p className="mt-2 mb-0 text-sm text-[var(--kd-text-muted)]">{copy.subheading}</p>
        </div>

        {/* Asymmetric 3-Cell Double-Bezel Bento */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Cell 1: Cobalt Double-Bezel Semantic Layer Card with Interactive Metric Inspector (7-col) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
            className="kd-bezel-shell lg:col-span-7"
          >
            <article className="kd-cobalt-card flex h-full flex-col justify-between rounded-[24px] p-6 text-white sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                  <AnimatedIcon
                    name="barChart2"
                    size={22}
                    strokeColor="#ffffff"
                    interaction="loop"
                  />
                </span>
                <span className="rounded-full border border-white/30 bg-white/12 px-3 py-1 text-xs font-semibold text-white">
                  {copy.semanticBadge}
                </span>
              </div>

              <div className="mt-6">
                <h3 className="m-0 text-xl leading-tight font-semibold tracking-tight text-white sm:text-2xl">
                  {copy.semanticTitle}
                </h3>
                <p className="mt-2 mb-0 max-w-[56ch] text-xs leading-relaxed text-[#e3f0ff] sm:text-sm">
                  {copy.semanticDesc}
                </p>
              </div>

              {/* Live Interactive Certified Metric Selector */}
              <div className="mt-6 rounded-2xl border border-white/25 bg-black/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-[0.1em] text-white/75 uppercase">
                    {copy.semanticPreviewLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {copy.semanticMetrics.map((m, idx) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setSelectedMetricIdx(idx)}
                        className={
                          idx === selectedMetricIdx
                            ? 'cursor-pointer rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#084da6]'
                            : 'cursor-pointer rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/85 hover:bg-white/22'
                        }
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <code className="mt-3 block overflow-x-auto rounded-xl bg-black/25 px-3 py-2 font-mono text-xs text-[#bae0ff]">
                  {activeMetric.formula}
                </code>
                <p className="mt-2 mb-0 text-[11px] font-medium text-white/80">
                  {activeMetric.consumers}
                </p>
              </div>
            </article>
          </motion.div>

          {/* Cell 2: Double-Bezel Governed AI Card (5-col) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.32, 0.72, 0, 1] }}
            className="kd-bezel-shell lg:col-span-5"
          >
            <article className="kd-bezel-core flex h-full flex-col justify-between p-6 sm:p-8">
              <div className="flex items-center gap-3.5">
                <CobaltGlassOrb />
                <span className="text-xs font-semibold text-[var(--kd-accent)]">{copy.aiTag}</span>
              </div>

              <div className="mt-8">
                <h3 className="m-0 text-xl leading-tight font-semibold tracking-tight text-[var(--kd-text)] sm:text-2xl">
                  {copy.aiTitle}
                </h3>
                <p className="mt-3 mb-0 text-xs leading-relaxed text-[var(--kd-text-muted)] sm:text-sm">
                  {copy.aiDesc}
                </p>
              </div>
            </article>
          </motion.div>

          {/* Cell 3: Full-Width Self-Contained Engine Bar (12-col) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, delay: 0.14, ease: [0.32, 0.72, 0, 1] }}
            className="kd-bezel-shell lg:col-span-12"
          >
            <article className="kd-bezel-core grid grid-cols-1 items-center gap-5 p-6 sm:p-7 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-2.5 inline-flex items-center gap-2 text-xs font-semibold text-[var(--kd-accent)]">
                  <AnimatedIcon name="cpu" size={19} interaction="loop" />
                  <span>{copy.engineTag}</span>
                </div>
                <h3 className="m-0 text-lg leading-tight font-semibold tracking-tight text-[var(--kd-text)] sm:text-xl">
                  {copy.engineTitle}
                </h3>
                <p className="mt-2 mb-0 max-w-[60ch] text-xs leading-relaxed text-[var(--kd-text-muted)] sm:text-sm">
                  {copy.engineDesc}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 lg:col-span-5 lg:justify-end">
                {copy.enginePills.map((pillLabel, idx) => (
                  <span
                    key={pillLabel}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--kd-divider)] bg-[var(--kd-accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--kd-text)]"
                  >
                    <AnimatedIcon
                      name={ENGINE_PILL_ICONS[idx] ?? 'shield'}
                      size={16}
                      strokeColor="var(--kd-accent)"
                      interaction="hover-replay"
                    />
                    <span>{pillLabel}</span>
                  </span>
                ))}
              </div>
            </article>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
