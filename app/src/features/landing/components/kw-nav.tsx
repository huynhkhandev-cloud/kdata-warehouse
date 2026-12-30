import { motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react'
import { useState } from 'react'
import { Icon } from '../../../components/ui/icon.tsx'
import type { KwCopy, Locale } from '../i18n/kworks-copy.ts'
import type { ThemeMode } from '../hooks/use-landing-prefs.ts'
import { USE_ICON } from './animated-icon.tsx'

interface KwNavProps {
  copy: KwCopy['nav']
  locale: Locale
  onLocaleChange: (next: Locale) => void
  theme: ThemeMode
  onToggleTheme: () => void
  onLogin: () => void
  onStart: () => void
}

const LINKS = [
  ['flow', '#flow'],
  ['features', '#features'],
  ['ecosystem', '#ecosystem'],
] as const

export function KwWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="kw-mark grid h-8 w-8 place-items-center rounded-[28%] p-[2px]">
        <span className="grid h-full w-full place-items-center rounded-[26%] bg-[#111827] text-[13px] font-extrabold text-white">
          K
        </span>
      </span>
      <span className="text-xl font-extrabold tracking-tight">
        kdata<span className="text-[var(--kw-accent)]">.</span>
      </span>
    </span>
  )
}

const SPRING = { type: 'spring', stiffness: 260, damping: 30 } as const

/** Three drops of glass that flow into one island once you scroll. */
export function KwNav({
  copy,
  locale,
  onLocaleChange,
  theme,
  onToggleTheme,
  onLogin,
  onStart,
}: KwNavProps) {
  const dark = theme === 'dark'
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28 })
  const [merged, setMerged] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setMerged(y > 60))

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 px-3">
      <div
        className={`mx-auto flex max-w-6xl items-center ${merged ? 'justify-center gap-1.5' : 'justify-between gap-2'}`}
      >
        <motion.div layout transition={SPRING} className="pointer-events-auto">
          <a
            href="#top"
            aria-label="KData"
            className="kw-glass kw-glass-strong flex h-14 items-center gap-2.5 rounded-full px-3 sm:pr-5"
          >
            <span className="relative grid size-10 place-items-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <motion.circle
                  cx="18"
                  cy="18"
                  r="16.5"
                  fill="none"
                  stroke="var(--kw-accent)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{ pathLength: progress }}
                />
              </svg>
              <span className="grid size-7 place-items-center rounded-[28%] bg-[#111827] text-[13px] font-extrabold text-white">
                K
              </span>
            </span>
            <span className="hidden text-xl leading-none font-extrabold tracking-tight sm:block">
              kdata<span className="text-[var(--kw-accent)]">.</span>
              <span className="mt-1 block text-[10px] font-semibold tracking-normal text-[var(--kw-muted)]">
                by Kworks
              </span>
            </span>
          </a>
        </motion.div>

        <motion.div layout transition={SPRING} className="pointer-events-auto hidden md:block">
          <ul className="kw-glass kw-glass-strong flex h-14 items-center gap-1 rounded-full px-2 text-sm font-semibold text-[var(--kw-muted)]">
            {LINKS.map(([key, href]) => (
              <li key={key}>
                <a
                  className="rounded-full px-4 py-2 transition-colors hover:bg-[color-mix(in_srgb,var(--kw-text)_8%,transparent)] hover:text-[var(--kw-text)]"
                  href={href}
                >
                  {copy[key]}
                </a>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div layout transition={SPRING} className="pointer-events-auto">
          <div className="kw-glass kw-glass-strong flex h-14 items-center gap-1.5 rounded-full px-2.5">
            <div
              role="group"
              aria-label={copy.language}
              className="hidden items-center rounded-full bg-[color-mix(in_srgb,var(--kw-text)_8%,transparent)] p-0.5 text-xs font-bold sm:flex"
            >
              {(['vi', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={locale === code}
                  onClick={() => onLocaleChange(code)}
                  className={`h-8 min-w-9 rounded-full px-2.5 uppercase transition-colors ${
                    locale === code
                      ? 'bg-[var(--kw-surface)] text-[var(--kw-text)] shadow-sm'
                      : 'text-[var(--kw-muted)]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={dark ? copy.themeToLight : copy.themeToDark}
              className="grid h-9 w-9 place-items-center rounded-full text-[var(--kw-text)] hover:bg-[color-mix(in_srgb,var(--kw-text)_8%,transparent)]"
            >
              <Icon animation={dark ? USE_ICON.sun : USE_ICON.moon} size={20} />
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="kw-ghost hidden !h-10 sm:inline-flex"
            >
              {copy.login}
            </button>
            <button type="button" onClick={onStart} className="kw-cta !h-10">
              {copy.start}
            </button>
          </div>
        </motion.div>
      </div>
    </header>
  )
}
