import { motion, useScroll, useSpring } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useNavigate } from 'react-router'
import logOut from 'react-useanimations/lib/logOut'
import { useSession } from '../../app/providers/session-provider.tsx'
import { Icon } from '../ui/icon.tsx'
import { ThemeLanguageControls } from './theme-language-controls.tsx'

export function AppShell() {
  const { t } = useTranslation()
  const { user, signOut } = useSession()
  const navigate = useNavigate()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.4 })

  return (
    <div className="min-h-[100dvh]">
      <motion.div
        aria-hidden
        className="fixed top-0 right-0 left-0 z-50 h-[3px] origin-left"
        style={{ scaleX: progress, background: 'var(--d-accent)' }}
      />
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--d-line)', background: 'var(--d-surface)' }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <nav className="flex items-center gap-4" aria-label="Main">
            <Link to="/" className="d-accent text-sm font-bold no-underline">
              KData
            </Link>
            <Link to="/workspaces" className="text-xs font-semibold no-underline">
              {t('nav.workspaces')}
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <ThemeLanguageControls />
            <span className="d-muted hidden text-xs sm:inline">{user?.display_name}</span>
            <button
              type="button"
              className="d-btn d-btn-quiet flex items-center gap-1"
              onClick={() => {
                void signOut().finally(() => navigate('/login', { replace: true }))
              }}
            >
              <Icon animation={logOut} size={18} />
              {t('nav.signOut')}
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
