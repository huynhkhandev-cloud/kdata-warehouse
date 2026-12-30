import { motion, useReducedMotion } from 'motion/react'
import type { LandingDictionary } from '../i18n/landing-copy.ts'
import { AnimatedIcon, type UseIconName } from './animated-icon.tsx'
import type { ChapterId } from './floating-island-nav.tsx'

export interface GuaranteesSectionProps {
  copy: LandingDictionary['guarantees']
  navCopy: LandingDictionary['nav']
  primaryCtaLabel: string
  onLaunchWorkspace: () => void
  onJumpToChapter: (id: ChapterId) => void
}

const GUARANTEE_ICONS: readonly UseIconName[] = ['zap', 'lock', 'checkCircle', 'shield'] as const

export function GuaranteesSection({
  copy,
  navCopy,
  primaryCtaLabel,
  onLaunchWorkspace,
  onJumpToChapter,
}: GuaranteesSectionProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section
      id="guarantees"
      aria-labelledby="guarantees-heading"
      className="flex min-h-[100dvh] w-full flex-col justify-center px-4 pt-20 pb-8 sm:px-6 lg:h-[100dvh] lg:snap-start lg:overflow-hidden lg:px-10 lg:pt-18 lg:pb-6"
    >
      <div className="mx-auto flex h-full w-full max-w-[1360px] flex-col justify-between gap-6">
        <div className="my-auto flex flex-col gap-6">
          <h2
            id="guarantees-heading"
            className="m-0 text-2xl leading-[1.12] font-light tracking-[-0.025em] text-[var(--kd-text)] sm:text-4xl xl:text-[44px]"
          >
            {copy.heading}
          </h2>

          {/* 4 Double-Bezel Architectural Guarantee Tiles */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {copy.items.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.32, 0.72, 0, 1] }}
                className="kd-bezel-shell"
              >
                <div className="kd-bezel-core flex h-full flex-col justify-between p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-3xl leading-none font-light tracking-[-0.03em] text-[var(--kd-accent)] tabular-nums sm:text-4xl">
                      {item.value}
                    </span>
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--kd-accent-soft)] text-[var(--kd-accent)]">
                      <AnimatedIcon
                        name={GUARANTEE_ICONS[idx] ?? 'checkCircle'}
                        size={19}
                        strokeColor="var(--kd-accent)"
                        interaction="hover-replay"
                      />
                    </span>
                  </div>

                  <div className="mt-5">
                    <h3 className="m-0 text-sm font-semibold text-[var(--kd-text)]">
                      {item.label}
                    </h3>
                    <p className="mt-1.5 mb-0 text-xs leading-relaxed text-[var(--kd-text-muted)]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Monumental Closing Launch Sanctuary */}
          <div className="kd-hero-stage relative overflow-hidden rounded-[28px] px-6 py-10 text-center sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              style={{
                fontFamily: 'var(--font-editorial)',
                color: 'var(--kd-watermark)',
              }}
              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-[clamp(3.6rem,14vw,10rem)] leading-none font-light tracking-[0.08em] select-none"
            >
              KDATA
            </div>

            <div className="relative z-10 mx-auto flex max-w-[540px] flex-col items-center">
              <h3 className="m-0 text-2xl leading-[1.12] font-light tracking-[-0.025em] text-[var(--kd-hero-text)] sm:text-4xl">
                {copy.closingTitle}
              </h3>
              <p className="mt-3 mb-0 max-w-[44ch] text-xs leading-relaxed text-[var(--kd-hero-sub)] sm:text-sm">
                {copy.closingDesc}
              </p>

              <div className="mt-6">
                <AnimatedIcon
                  name="arrowRight"
                  size={18}
                  strokeColor="var(--kd-accent)"
                  interaction="hover"
                  renderWrapper={(eventProps, iconNode) => (
                    <button
                      type="button"
                      {...eventProps}
                      onClick={(e) => {
                        eventProps.onClick(e)
                        onLaunchWorkspace()
                      }}
                      className="group inline-flex cursor-pointer items-center gap-3 whitespace-nowrap rounded-full bg-[var(--kd-accent)] py-1.5 pr-1.5 pl-6 text-xs font-semibold text-white shadow-[0_14px_32px_-10px_var(--kd-accent-glow)] transition-all duration-300 hover:bg-[var(--kd-accent-hover)] active:scale-[0.98] sm:text-sm"
                    >
                      <span>{primaryCtaLabel}</span>
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white transition-transform duration-300 group-hover:translate-x-0.5 group-hover:scale-105">
                        {iconNode}
                      </span>
                    </button>
                  )}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Compact Luxury Footer */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-[var(--kd-divider)] pt-4 text-xs text-[var(--kd-text-muted)] sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-[var(--kd-text)]">
            <span>KData</span>
            <span className="opacity-45">·</span>
            <span className="font-normal text-[var(--kd-text-muted)]">{copy.footerTagline}</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-4">
            {(
              [
                ['hero', navCopy.overview],
                ['pipeline', navCopy.pipeline],
                ['capabilities', navCopy.capabilities],
                ['guarantees', navCopy.guarantees],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onJumpToChapter(id)}
                className="cursor-pointer border-0 bg-transparent p-0 text-xs text-[var(--kd-text-muted)] transition-colors hover:text-[var(--kd-text)]"
              >
                {label}
              </button>
            ))}
          </nav>
        </footer>
      </div>
    </section>
  )
}
