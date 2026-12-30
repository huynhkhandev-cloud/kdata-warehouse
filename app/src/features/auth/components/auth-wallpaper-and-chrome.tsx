import {
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import { type ReactNode, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useTheme } from '../../../app/providers/theme-provider.tsx'
import { LANGUAGE_KEY, type Language } from '../../../lib/i18n/index.ts'
import { AnimatedIcon, type UseIconName } from '../../landing/components/animated-icon.tsx'

const BLOBS = [
  { color: '#0d72e4', box: 'top-[-12vh] right-[-8vw] h-[70vh] w-[62vw] rotate-[-18deg]' },
  { color: '#38bdf8', box: 'top-[32vh] left-[-14vw] h-[56vh] w-[52vw] rotate-[22deg]' },
  { color: '#14b8a6', box: 'bottom-[-18vh] right-[6vw] h-[60vh] w-[54vw] rotate-[12deg]' },
  { color: '#f59e0b', box: 'top-[8vh] left-[18vw] h-[38vh] w-[32vw] rotate-[-28deg]' },
] as const

const STARS = ['top-[7px] left-[10px]', 'top-[17px] left-[18px]', 'top-[9px] left-[24px]'] as const
const LOCALES: readonly Language[] = ['vi', 'en']

const DOCK_ITEMS: readonly {
  id: 'top' | 'pipeline' | 'capabilities' | 'guarantees'
  to: string
  icon: UseIconName
  tile: string
}[] = [
  { id: 'top', to: '/', icon: 'arrowUp', tile: 'from-[#64748b] to-[#334155]' },
  { id: 'pipeline', to: '/#pipeline', icon: 'gitMerge', tile: 'from-[#38bdf8] to-[#0284c7]' },
  {
    id: 'capabilities',
    to: '/#capabilities',
    icon: 'layers',
    tile: 'from-[#2dd4bf] to-[#0d9488]',
  },
  { id: 'guarantees', to: '/#guarantees', icon: 'shield', tile: 'from-[#60a5fa] to-[#1d4ed8]' },
]

/** Geometric faceted sapphire prism mark representing KData Warehouse. */
export function KDataMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id="kd-prism-a"
          x1="6"
          y1="4"
          x2="34"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#38BDF8" />
          <stop offset="0.52" stopColor="#0D72E4" />
          <stop offset="1" stopColor="#073B82" />
        </linearGradient>
        <linearGradient
          id="kd-prism-b"
          x1="20"
          y1="5"
          x2="34"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#BAE6FD" stopOpacity="0.92" />
          <stop offset="1" stopColor="#0284C7" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill="url(#kd-prism-a)" />
      <polygon points="20,7 31,18 20,33 9,18" fill="url(#kd-prism-b)" fillOpacity="0.42" />
      <polygon points="20,7 31,18 20,21" fill="#FFFFFF" fillOpacity="0.88" />
      <polygon points="20,7 9,18 20,21" fill="#E0F2FE" fillOpacity="0.62" />
      <polygon points="20,21 31,18 20,33" fill="#0369A1" fillOpacity="0.72" />
      <polygon points="20,21 9,18 20,33" fill="#BAE6FD" fillOpacity="0.48" />
    </svg>
  )
}

/** Breathing ambient radial colour blobs behind the Liquid Glass desk. */
export function AuthWallpaper() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {BLOBS.map((blob) => (
        <div
          key={blob.color}
          data-blob
          style={{
            opacity: 'var(--wall-opacity)',
            background: `radial-gradient(closest-side, ${blob.color}, ${blob.color}99 45%, transparent 100%)`,
          }}
          className={`absolute rounded-[50%] ${blob.box}`}
        />
      ))}
    </div>
  )
}

function AuthLocaleSegment() {
  const { t, i18n } = useTranslation()
  const active: Language = i18n.language.toLowerCase().startsWith('vi') ? 'vi' : 'en'

  const selectLocale = (next: Language) => {
    window.localStorage.setItem(LANGUAGE_KEY, next)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next
    }
    void i18n.changeLanguage(next)
  }

  return (
    <div
      role="group"
      aria-label={t('nav.language')}
      className="kd-lg-track flex h-9 items-center rounded-full p-[3px]"
    >
      {LOCALES.map((code) => {
        const current = active === code
        return (
          <button
            key={code}
            type="button"
            onClick={() => selectLocale(code)}
            aria-pressed={current}
            aria-label={code === 'vi' ? t('auth.menu.langVi') : t('auth.menu.langEn')}
            className={`relative isolate cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold uppercase transition-colors ${
              current
                ? 'text-[var(--kd-text)]'
                : 'text-[var(--kd-text-muted)] hover:text-[var(--kd-text)]'
            }`}
          >
            {current ? (
              <motion.span
                layoutId="kd-auth-locale"
                transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                className="kd-lg-thumb absolute inset-0 -z-10 rounded-full"
              />
            ) : null}
            {code}
          </button>
        )
      })}
    </div>
  )
}

/** KTask-style day/night sky switch: sun rolls across the sky and becomes the moon. */
function AuthThemeSwitch() {
  const { t } = useTranslation()
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={dark ? t('auth.menu.switchToLight') : t('auth.menu.switchToDark')}
      onClick={toggle}
      className={`relative h-9 w-16 shrink-0 cursor-pointer overflow-hidden rounded-full border-0 shadow-[inset_0_2px_5px_rgb(0_0_0/0.28),0_1px_0_rgb(255_255_255/0.45)] ${
        dark
          ? 'bg-gradient-to-br from-[#081229] to-[#1e3a6e]'
          : 'bg-gradient-to-br from-[#38bdf8] to-[#bae6fd]'
      }`}
    >
      {dark ? (
        STARS.map((star) => (
          <span
            key={star}
            aria-hidden="true"
            className={`absolute size-[2px] rounded-full bg-white ${star}`}
          />
        ))
      ) : (
        <span
          aria-hidden="true"
          className="absolute right-[7px] bottom-[7px] h-2.5 w-5 rounded-full bg-white/90 shadow-[-6px_3px_0_-2px_rgb(255_255_255/0.75)]"
        />
      )}
      <motion.span
        initial={false}
        animate={{ x: dark ? 28 : 0, rotate: dark ? 360 : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className={`absolute top-[3px] left-[3px] grid size-[30px] place-items-center rounded-full shadow-[0_3px_8px_rgb(0_0_0/0.35),inset_0_1px_1px_rgb(255_255_255/0.9)] ${
          dark
            ? 'bg-gradient-to-b from-[#f0f6ff] to-[#c3d4f2] text-[#1e3a6e]'
            : 'bg-gradient-to-b from-[#fff3b0] to-[#ffb020] text-[#9a4d00]'
        }`}
      >
        <AnimatedIcon
          key={theme}
          name={dark ? 'moon' : 'sun'}
          size={16}
          strokeColor={dark ? '#1e3a6e' : '#9a4d00'}
        />
      </motion.span>
    </button>
  )
}

/** Detached Liquid Glass islands floating at the top of the lock-screen desk. */
export function AuthMenuBar({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation()

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 px-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
        <div className="pointer-events-auto">
          <div className="kd-lg kd-lg-strong flex h-14 items-center rounded-full px-3 sm:pr-5">
            <Link
              to="/"
              aria-label="KData"
              className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[var(--kd-text)] no-underline"
            >
              <span className="relative grid size-9 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle
                    cx="18"
                    cy="18"
                    r="16.5"
                    fill="none"
                    stroke="var(--kd-accent)"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                </svg>
                <KDataMark size={25} />
              </span>
              <span className="hidden leading-none sm:block">
                KData
                <span className="mt-1 block text-[10px] font-semibold text-[var(--kd-text-muted)]">
                  {t('auth.menu.byline')}
                </span>
              </span>
            </Link>
          </div>
        </div>

        <nav aria-label="KData overview" className="pointer-events-auto hidden lg:block">
          <div className="kd-lg kd-lg-strong flex h-14 items-center gap-1 rounded-full px-3">
            <Link
              to="/#pipeline"
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--kd-text-muted)] no-underline transition-colors hover:text-[var(--kd-text)]"
            >
              {t('auth.menu.pipeline')}
            </Link>
            <Link
              to="/#capabilities"
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--kd-text-muted)] no-underline transition-colors hover:text-[var(--kd-text)]"
            >
              {t('auth.menu.capabilities')}
            </Link>
            <Link
              to="/#guarantees"
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--kd-text-muted)] no-underline transition-colors hover:text-[var(--kd-text)]"
            >
              {t('auth.menu.guarantees')}
            </Link>
          </div>
        </nav>

        <div className="pointer-events-auto">
          <div className="kd-lg kd-lg-strong flex h-14 items-center gap-2 rounded-full px-2.5">
            <AuthLocaleSegment />
            <AuthThemeSwitch />
            {signedIn ? (
              <Link
                to="/workspaces"
                className="hidden rounded-full bg-[var(--kd-accent)] px-4 py-2 text-xs font-bold whitespace-nowrap text-white no-underline shadow-sm sm:inline-flex"
              >
                {t('auth.menu.openWorkspaces')}
              </Link>
            ) : (
              <Link
                to="/"
                className="hidden rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap text-[var(--kd-text-muted)] no-underline transition-colors hover:text-[var(--kd-text)] sm:inline-flex"
              >
                {t('auth.menu.home')}
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

/** macOS-style dock whose squircle tiles magnify smoothly near the pointer. */
export function AuthDock({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation()
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)

  return (
    <nav
      data-auth-dock
      aria-label={t('auth.dock.label')}
      className="fixed inset-x-0 bottom-3 z-40 hidden justify-center md:flex"
    >
      <div
        onPointerMove={(event) => mouseX.set(event.clientX)}
        onPointerLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
        className="kd-lg flex h-[68px] items-end gap-3 rounded-[24px] px-3 pb-2.5"
      >
        {DOCK_ITEMS.map(({ id, to, icon, tile }) => {
          const label = t(`auth.dock.${id}`)
          return (
            <DockTile key={id} mouseX={mouseX} label={label} tile={tile}>
              <Link
                to={to}
                aria-label={label}
                className="grid size-full place-items-center text-white no-underline"
              >
                <AnimatedIcon name={icon} size={22} strokeColor="#ffffff" />
              </Link>
            </DockTile>
          )
        })}
        <DockTile
          mouseX={mouseX}
          label={t(signedIn ? 'auth.dock.open' : 'auth.dock.signIn')}
          tile="from-[#38bdf8] to-[#0a6ad4]"
        >
          <Link
            to={signedIn ? '/workspaces' : '/login'}
            aria-label={t(signedIn ? 'auth.dock.open' : 'auth.dock.signIn')}
            className="grid size-full place-items-center text-white no-underline"
          >
            <AnimatedIcon name={signedIn ? 'database' : 'logIn'} size={22} strokeColor="#ffffff" />
          </Link>
        </DockTile>
      </div>
    </nav>
  )
}

function DockTile({
  mouseX,
  label,
  tile,
  children,
}: {
  mouseX: MotionValue<number>
  label: string
  tile: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const distance = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect()
    return box ? x - box.x - box.width / 2 : Number.POSITIVE_INFINITY
  })
  const target = useTransform(distance, [-130, 0, 130], [48, reduce ? 48 : 76, 48])
  const size = useSpring(target, { stiffness: 320, damping: 24, mass: 0.4 })

  return (
    <motion.div
      ref={ref}
      style={{ width: size, height: size }}
      className={`group relative rounded-[28%] bg-gradient-to-b text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_6px_14px_-6px_rgb(0_0_0/0.45)] ${tile}`}
    >
      {children}
      <span
        aria-hidden="true"
        className="kd-lg kd-lg-strong pointer-events-none !absolute -top-10 left-1/2 -translate-x-1/2 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[var(--kd-text)] opacity-0 transition-opacity group-hover:opacity-100"
      >
        {label}
      </span>
    </motion.div>
  )
}
