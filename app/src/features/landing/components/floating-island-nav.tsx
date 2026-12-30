import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { useState } from 'react'
import type { ThemeMode } from '../hooks/use-landing-prefs.ts'
import type { LandingDictionary, Locale } from '../i18n/landing-copy.ts'
import { AnimatedIcon } from './animated-icon.tsx'

export type ChapterId = 'hero' | 'pipeline' | 'capabilities' | 'guarantees'

export interface FloatingIslandNavProps {
  copy: LandingDictionary['nav']
  locale: Locale
  onLocaleChange: (next: Locale) => void
  theme: ThemeMode
  onToggleTheme: () => void
  activeChapter: ChapterId
  onJumpToChapter: (id: ChapterId) => void
  onReplayIntro: () => void
  onLaunchWorkspace: () => void
}

const CHAPTER_ORDER: readonly { id: ChapterId; num: string }[] = [
  { id: 'hero', num: '01' },
  { id: 'pipeline', num: '02' },
  { id: 'capabilities', num: '03' },
  { id: 'guarantees', num: '04' },
] as const

export function FloatingIslandNav({
  copy,
  locale,
  onLocaleChange,
  theme,
  onToggleTheme,
  activeChapter,
  onJumpToChapter,
  onReplayIntro,
  onLaunchWorkspace,
}: FloatingIslandNavProps) {
  const prefersReducedMotion = useReducedMotion()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.35,
  })

  const navLabels: Record<ChapterId, string> = {
    hero: copy.overview,
    pipeline: copy.pipeline,
    capabilities: copy.capabilities,
    guarantees: copy.guarantees,
  }

  return (
    <>
      {/* Detached Floating Fluid Island Navbar */}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-4 sm:px-6">
        <header className="kd-floating-island pointer-events-auto flex h-14 w-full max-w-[1320px] items-center justify-between gap-3 rounded-full px-3.5 sm:px-5">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onJumpToChapter('hero')}
            className="flex cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-[var(--kd-text)] transition-opacity hover:opacity-85"
          >
            <svg
              width="26"
              height="22"
              viewBox="0 0 28 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M14 1.5L26 12L14 22.5L2 12L14 1.5Z"
                fill="currentColor"
                fillOpacity="0.18"
                stroke="currentColor"
                strokeOpacity="0.5"
              />
              <path d="M14 6.2L20.8 12L14 17.8L7.2 12L14 6.2Z" fill="var(--kd-accent)" />
            </svg>
            <span className="text-sm font-semibold tracking-tight">KData</span>
          </button>

          {/* Desktop Chapter Pills */}
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {CHAPTER_ORDER.map((ch) => {
              const isActive = activeChapter === ch.id
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onJumpToChapter(ch.id)}
                  className={
                    isActive
                      ? 'relative cursor-pointer rounded-full border-0 bg-transparent px-3.5 py-1.5 text-xs font-semibold text-white'
                      : 'relative cursor-pointer rounded-full border-0 bg-transparent px-3.5 py-1.5 text-xs font-medium text-[var(--kd-text-muted)] transition-colors hover:text-[var(--kd-text)]'
                  }
                >
                  {isActive ? (
                    <motion.span
                      layoutId="kd-nav-active-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 30 }
                      }
                      className="absolute inset-0 rounded-full bg-[var(--kd-accent)]"
                    />
                  ) : null}
                  <span className="relative z-10">{navLabels[ch.id]}</span>
                </button>
              )
            })}
          </nav>

          {/* Controls: Language VI/EN + Theme Light/Dark + Replay + Start Workspace */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Bilingual VI / EN Switcher */}
            <div
              role="group"
              aria-label={copy.languageLabel}
              className="inline-flex items-center rounded-full border border-[var(--kd-divider)] p-0.5"
            >
              {(['vi', 'en'] as const).map((lang) => {
                const selected = locale === lang
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onLocaleChange(lang)}
                    className={
                      selected
                        ? 'cursor-pointer rounded-full bg-[var(--kd-accent)] px-2.5 py-1 text-[11px] font-semibold text-white uppercase'
                        : 'cursor-pointer rounded-full bg-transparent px-2.5 py-1 text-[11px] font-medium text-[var(--kd-text-muted)] uppercase hover:text-[var(--kd-text)]'
                    }
                  >
                    {lang}
                  </button>
                )
              })}
            </div>

            {/* Light / Dark Mode Button (UseAnimations sun / moon) */}
            <button
              type="button"
              data-testid="theme-toggle"
              aria-label={theme === 'dark' ? copy.switchThemeLight : copy.switchThemeDark}
              onClick={onToggleTheme}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[var(--kd-divider)] bg-transparent text-[var(--kd-text)] transition-transform duration-200 hover:scale-105 active:scale-95"
            >
              <AnimatedIcon
                key={theme}
                name={theme === 'dark' ? 'sun' : 'moon'}
                size={17}
                interaction="hover-replay"
              />
            </button>

            <button
              type="button"
              onClick={onReplayIntro}
              className="hidden cursor-pointer whitespace-nowrap rounded-full border border-[var(--kd-divider)] bg-transparent px-3 py-1.5 text-xs font-medium text-[var(--kd-text-muted)] transition-colors hover:text-[var(--kd-text)] lg:inline-flex"
            >
              {copy.replayIntro}
            </button>

            <button
              type="button"
              onClick={onLaunchWorkspace}
              className="hidden cursor-pointer whitespace-nowrap rounded-full bg-[var(--kd-accent)] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_var(--kd-accent-glow)] transition-all hover:bg-[var(--kd-accent-hover)] active:scale-[0.98] sm:inline-flex"
            >
              {copy.startWorkspace}
            </button>

            {/* Mobile Hamburger Morph Toggle */}
            <button
              type="button"
              aria-label={mobileOpen ? copy.closeMenu : copy.openMenu}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[var(--kd-divider)] bg-transparent text-[var(--kd-text)] md:hidden"
            >
              <AnimatedIcon name="menu2" size={19} interaction="click-toggle" active={mobileOpen} />
            </button>
          </div>
        </header>
      </div>

      {/* Full-Screen Frosted Glass Mobile Navigation Overlay */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            key="kd-mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="kd-floating-island fixed inset-0 z-30 flex flex-col justify-center px-8 md:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col gap-5">
              {CHAPTER_ORDER.map((ch, idx) => (
                <motion.button
                  key={ch.id}
                  type="button"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + idx * 0.05, duration: 0.35 }}
                  onClick={() => {
                    setMobileOpen(false)
                    onJumpToChapter(ch.id)
                  }}
                  className="flex cursor-pointer items-baseline gap-3 border-0 bg-transparent p-0 text-left text-2xl font-light text-[var(--kd-text)]"
                >
                  <span className="text-xs font-semibold text-[var(--kd-accent)]">{ch.num}</span>
                  <span>{navLabels[ch.id]}</span>
                </motion.button>
              ))}

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.35 }}
                className="mt-4 flex flex-wrap gap-3 pt-4 border-t border-[var(--kd-divider)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onLaunchWorkspace()
                  }}
                  className="cursor-pointer rounded-full bg-[var(--kd-accent)] px-6 py-3 text-sm font-semibold text-white"
                >
                  {copy.startWorkspace}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onReplayIntro()
                  }}
                  className="cursor-pointer rounded-full border border-[var(--kd-divider)] bg-transparent px-5 py-3 text-sm font-medium text-[var(--kd-text)]"
                >
                  {copy.replayIntro}
                </button>
              </motion.div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Desktop Right Interactive Viewport Progress Rail */}
      <aside
        aria-label="Viewport chapters"
        className="kd-floating-island fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 rounded-full px-2 py-3.5 xl:flex"
      >
        {CHAPTER_ORDER.map((ch) => {
          const active = activeChapter === ch.id
          return (
            <button
              key={ch.id}
              type="button"
              title={navLabels[ch.id]}
              aria-label={`${ch.num} ${navLabels[ch.id]}`}
              onClick={() => onJumpToChapter(ch.id)}
              className={
                active
                  ? 'grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-[var(--kd-accent)] text-[10px] font-bold text-white transition-transform scale-105'
                  : 'grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-transparent text-[10px] font-medium text-[var(--kd-text-muted)] transition-colors hover:text-[var(--kd-text)]'
              }
            >
              {ch.num}
            </button>
          )
        })}
        <div className="mt-1 h-12 w-1 overflow-hidden rounded-full bg-[var(--kd-divider)]">
          <motion.div
            style={{ scaleY: smoothProgress }}
            className="h-full w-full origin-top rounded-full bg-[var(--kd-accent)]"
          />
        </div>
      </aside>
    </>
  )
}
