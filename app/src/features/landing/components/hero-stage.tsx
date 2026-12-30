import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import type { PointerEvent } from 'react'
import type { ThemeMode } from '../hooks/use-landing-prefs.ts'
import type { LandingDictionary } from '../i18n/landing-copy.ts'
import { AnimatedIcon } from './animated-icon.tsx'
import { CobaltGlassOrb, CrystalVaultEmblem } from './cobalt-glass-orb.tsx'
import { CrystalPrismCanvas } from './crystal-prism-canvas.tsx'
import type { ChapterId } from './floating-island-nav.tsx'

export interface HeroStageProps {
  ready: boolean
  theme: ThemeMode
  copy: LandingDictionary['hero']
  onLaunchWorkspace: () => void
  onJumpToChapter: (id: ChapterId) => void
}

export function HeroStage({
  ready,
  theme,
  copy,
  onLaunchWorkspace,
  onJumpToChapter,
}: HeroStageProps) {
  const prefersReducedMotion = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const pointerX = useSpring(rawX, { stiffness: 75, damping: 20, mass: 0.5 })
  const pointerY = useSpring(rawY, { stiffness: 75, damping: 20, mass: 0.5 })

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1
    rawX.set(nx)
    rawY.set(ny)
  }

  const handlePointerLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <section
      id="hero"
      aria-label="KData Hero"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="flex min-h-[100dvh] w-full flex-col justify-center px-2.5 pt-20 pb-4 sm:px-4 sm:pt-22 lg:h-[100dvh] lg:snap-start lg:overflow-hidden lg:px-6 lg:pt-20 lg:pb-5"
    >
      <div className="kd-hero-stage relative mx-auto flex h-full min-h-[calc(100dvh-6.25rem)] w-full max-w-[1440px] flex-col justify-between overflow-hidden rounded-[28px] px-5 py-6 sm:px-8 sm:py-7 lg:rounded-[34px] lg:px-11 lg:py-8">
        {/* Monumental Editorial Backdrop Wordmark layered behind 3D Sapphire Crystal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[8%] z-0 flex items-center justify-center overflow-hidden select-none sm:top-[7%]"
        >
          <motion.span
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.9, delay: 0.08, ease: [0.32, 0.72, 0, 1] }}
            style={{
              fontFamily: 'var(--font-editorial)',
              color: 'var(--kd-watermark)',
              maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0.12) 100%)',
              WebkitMaskImage:
                'linear-gradient(180deg, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0.12) 100%)',
            }}
            className="text-[clamp(4.8rem,20vw,16.2rem)] leading-[0.86] font-light tracking-[0.06em]"
          >
            KDATA
          </motion.span>
        </div>

        {/* Central Real-Time 3D WebGL Sapphire Crystal Monolith */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 14 }}
          animate={ready ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.92, y: 14 }}
          transition={{ duration: 0.95, delay: 0.14, ease: [0.32, 0.72, 0, 1] }}
          className="pointer-events-none absolute inset-x-0 top-[4%] bottom-[6%] z-10 mx-auto max-w-[660px]"
        >
          <CrystalPrismCanvas pointerX={pointerX} pointerY={pointerY} theme={theme} />
        </motion.div>

        {/* Bottom Asymmetric Hero Grid: Headline + Button-in-Button CTAs (4-col) & 3 Glass Cards (8-col) */}
        <div className="relative z-20 mt-auto grid grid-cols-1 items-end gap-5 pt-44 sm:pt-52 lg:grid-cols-12 lg:gap-5 lg:pt-36">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.7, delay: 0.22, ease: [0.32, 0.72, 0, 1] }}
            className="flex flex-col items-start gap-3.5 lg:col-span-4 lg:pb-1"
          >
            <h1 className="m-0 text-3xl leading-[1.08] font-light tracking-[-0.028em] text-[var(--kd-hero-text)] drop-shadow-[0_2px_18px_rgba(8,24,48,0.22)] sm:text-[42px] xl:text-[48px]">
              {copy.headlineTop}
              <br />
              <span className="font-extralight opacity-65">{copy.headlineAmp}</span>{' '}
              {copy.headlineBottom}
            </h1>

            <p className="m-0 max-w-[32ch] text-xs leading-relaxed text-[var(--kd-hero-sub)] sm:text-sm">
              {copy.subtext}
            </p>

            {/* Nested Button-in-Button CTA Architecture + Secondary Pill */}
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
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
                    className="group inline-flex cursor-pointer items-center gap-3 whitespace-nowrap rounded-full bg-[var(--kd-accent)] py-1.5 pr-1.5 pl-5 text-xs font-semibold text-white shadow-[0_14px_32px_-10px_var(--kd-accent-glow)] transition-all duration-300 hover:bg-[var(--kd-accent-hover)] active:scale-[0.98] sm:text-sm"
                  >
                    <span>{copy.primaryCta}</span>
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white transition-transform duration-300 group-hover:translate-x-0.5 group-hover:scale-105">
                      {iconNode}
                    </span>
                  </button>
                )}
              />

              <button
                type="button"
                onClick={() => onJumpToChapter('pipeline')}
                className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full bg-[var(--kd-pill-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--kd-pill-text)] shadow-[0_10px_24px_-10px_rgba(8,24,48,0.22)] transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] sm:text-sm"
              >
                {copy.secondaryCta}
              </button>
            </div>
          </motion.div>

          {/* 3-Card Asymmetric Double-Bezel Frosted Cluster */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: 0.76, delay: 0.3, ease: [0.32, 0.72, 0, 1] }}
            className="grid grid-cols-1 items-end gap-3.5 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-12"
          >
            {/* Card 1: Translucent Lineage Card */}
            <AnimatedIcon
              name="arrowUpRight"
              size={16}
              strokeColor="#ffffff"
              interaction="hover"
              renderWrapper={(eventProps, iconNode) => (
                <button
                  type="button"
                  {...eventProps}
                  onClick={(e) => {
                    eventProps.onClick(e)
                    onJumpToChapter('pipeline')
                  }}
                  className="kd-glass-translucent group relative flex min-h-[146px] cursor-pointer items-center gap-3.5 rounded-[24px] p-4 text-left text-white transition-transform duration-300 hover:-translate-y-1 lg:col-span-4"
                >
                  <span className="absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-white/20">
                    {iconNode}
                  </span>
                  <CrystalVaultEmblem />
                  <div className="flex flex-col items-start gap-1.5 pr-5">
                    <span className="rounded-full border border-white/40 bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                      {copy.cardLineageTag}
                    </span>
                    <span className="text-xs leading-snug font-medium text-white sm:text-[13px]">
                      {copy.cardLineageTitle}
                    </span>
                  </div>
                </button>
              )}
            />

            {/* Card 2: Signature Notched Elevated Card with Swirling Cobalt Glass Orb */}
            <div className="relative lg:col-span-4">
              <div className="kd-bezel-core relative z-10 -mb-5 ml-0 inline-flex h-[68px] w-[92px] items-center justify-center rounded-t-[24px] rounded-br-[22px] border-b-0">
                <CobaltGlassOrb />
              </div>

              <AnimatedIcon
                name="arrowUpRight"
                size={16}
                strokeColor="var(--kd-text)"
                interaction="hover"
                renderWrapper={(eventProps, iconNode) => (
                  <button
                    type="button"
                    {...eventProps}
                    onClick={(e) => {
                      eventProps.onClick(e)
                      onJumpToChapter('capabilities')
                    }}
                    className="kd-bezel-core group relative flex min-h-[158px] w-full cursor-pointer flex-col justify-end rounded-[24px] rounded-tl-none p-5 pt-9 text-left transition-transform duration-300 hover:-translate-y-1"
                  >
                    <span className="absolute top-3.5 right-3.5 grid h-7 w-7 place-items-center rounded-full bg-[var(--kd-accent-soft)]">
                      {iconNode}
                    </span>
                    <h2 className="m-0 text-base leading-tight font-semibold tracking-tight text-[var(--kd-text)]">
                      {copy.cardAiTitle}
                    </h2>
                    <p className="mt-1.5 mb-0 text-xs leading-relaxed text-[var(--kd-text-muted)]">
                      {copy.cardAiDesc}
                    </p>
                  </button>
                )}
              />
            </div>

            {/* Right Stack: Medallion Strata Pill + Card 3 Speed Metric */}
            <div className="flex flex-col gap-2.5 sm:col-span-2 lg:col-span-4">
              <div className="kd-glass-translucent inline-flex items-center gap-2.5 self-start rounded-full px-3 py-1.5 lg:self-end">
                <div className="flex -space-x-1.5" aria-hidden="true">
                  <span className="inline-block h-4 w-4 rounded-full border border-white/80 bg-[#d99156]" />
                  <span className="inline-block h-4 w-4 rounded-full border border-white/80 bg-[#bfd4e8]" />
                  <span className="inline-block h-4 w-4 rounded-full border border-white/80 bg-[#0a6ad4]" />
                </div>
                <span className="pr-1 text-[11px] font-semibold text-white">
                  {copy.medallionPill}
                </span>
              </div>

              <AnimatedIcon
                name="arrowUpRight"
                size={16}
                strokeColor="#ffffff"
                interaction="hover"
                renderWrapper={(eventProps, iconNode) => (
                  <button
                    type="button"
                    {...eventProps}
                    onClick={(e) => {
                      eventProps.onClick(e)
                      onJumpToChapter('guarantees')
                    }}
                    className="kd-glass-translucent group relative flex min-h-[146px] w-full cursor-pointer flex-col justify-between rounded-[24px] p-4.5 text-left text-white transition-transform duration-300 hover:-translate-y-1"
                  >
                    <span className="absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-white/20">
                      {iconNode}
                    </span>
                    <div className="text-[40px] leading-none font-light tracking-[-0.03em] text-white tabular-nums">
                      {copy.cardSpeedValue}
                    </div>
                    <p className="m-0 max-w-[26ch] text-xs leading-relaxed text-white/90">
                      {copy.cardSpeedDesc}
                    </p>
                  </button>
                )}
              />
            </div>
          </motion.div>
        </div>

        {/* Bottom Scroll Cue with UseAnimations scrollDown */}
        <div className="relative z-20 mt-3 hidden justify-center lg:flex">
          <button
            type="button"
            onClick={() => onJumpToChapter('pipeline')}
            className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-[11px] font-medium text-white/85 transition-opacity hover:opacity-100"
          >
            <AnimatedIcon name="scrollDown" size={18} strokeColor="#ffffff" loop autoplay />
            <span>{copy.scrollCue}</span>
          </button>
        </div>
      </div>
    </section>
  )
}
