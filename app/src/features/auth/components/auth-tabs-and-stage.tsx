import { motion, useReducedMotion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

const EASE = [0.16, 1, 0.3, 1] as const

const TABS = [
  { path: '/login', labelKey: 'auth.signIn' },
  { path: '/signup', labelKey: 'auth.signUp' },
] as const

function normalizeTabPath(pathname: string): '/login' | '/signup' | null {
  if (pathname === '/login') return '/login'
  if (pathname === '/signup' || pathname === '/register') return '/signup'
  return null
}

/** Segmented Liquid Glass tabs switching between Sign In and Create Account. */
export function AuthTabs() {
  const { t } = useTranslation()
  const { pathname, search, state } = useLocation()
  const activeTab = normalizeTabPath(pathname)

  if (activeTab === null) return null

  return (
    <nav
      aria-label="Authentication mode"
      className="kd-lg-track mx-auto grid w-full grid-cols-2 rounded-full p-1"
    >
      {TABS.map((tab) => {
        const current = tab.path === activeTab
        return (
          <Link
            key={tab.path}
            to={{ pathname: tab.path, search }}
            state={state}
            aria-current={current ? 'page' : undefined}
            className={`relative isolate rounded-full py-2 text-center text-sm font-bold no-underline transition-colors ${
              current
                ? 'text-[var(--kd-text)]'
                : 'text-[var(--kd-text-muted)] hover:text-[var(--kd-text)]'
            }`}
          >
            {current ? (
              <motion.span
                layoutId="kd-auth-tab"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="kd-lg-thumb absolute inset-0 -z-10 rounded-full"
              />
            ) : null}
            {t(tab.labelKey)}
          </Link>
        )
      })}
    </nav>
  )
}

/** Smoothly glides the glass card to its new height while sliding the next form in. */
export function AuthStage({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const reduce = useReducedMotion()
  const content = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')
  const from = pathname === '/signup' || pathname === '/register' ? 28 : -28

  useEffect(() => {
    const node = content.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (node.offsetHeight > 0) {
        setHeight(node.offsetHeight)
      }
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.div
      initial={false}
      animate={{ height }}
      transition={{ duration: reduce ? 0 : 0.45, ease: EASE }}
      className="kd-auth-stage overflow-hidden"
    >
      <div ref={content} className="kd-auth-stage-body">
        <motion.div
          key={pathname}
          initial={reduce ? false : { opacity: 0, x: from }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {children}
        </motion.div>
      </div>
    </motion.div>
  )
}
