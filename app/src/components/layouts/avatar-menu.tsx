import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import globe from 'react-useanimations/lib/globe'
import logOut from 'react-useanimations/lib/logOut'
import moon from 'react-useanimations/lib/moon'
import sun from 'react-useanimations/lib/sun'
import userPlus from 'react-useanimations/lib/userPlus'
import { useSession } from '../../app/providers/session-provider.tsx'
import { useTheme } from '../../app/providers/theme-provider.tsx'
import { LANGUAGE_KEY, type Language } from '../../lib/i18n/index.ts'
import { Icon } from '../ui/icon.tsx'
import { ShortcutsList } from './header-tools.tsx'
import { useDismiss } from './use-dismiss.ts'

const SHORT_NAME_MAX = 14

/** Full name when it fits; otherwise the given name (last word, Vietnamese order). */
function shortName(name: string): string {
  const full = name.trim().replace(/\s+/g, ' ')
  if (full.length <= SHORT_NAME_MAX) return full
  return full.split(' ').at(-1) ?? full
}

/** Account dropdown: identity, language, theme, members shortcut and sign-out. */
export function AvatarMenu() {
  const { t, i18n } = useTranslation()
  const { user, signOut } = useSession()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const { open, setOpen, ref } = useDismiss<HTMLDivElement>()
  const name = user?.display_name ?? ''
  const next: Language = i18n.language === 'vi' ? 'en' : 'vi'
  return (
    <div className="avatar-wrap me-wrap" ref={ref}>
      <button
        type="button"
        className="me"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={name}
        title={name}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="avatar" aria-hidden>
          <span className="avatar-core">{name.slice(0, 1).toUpperCase()}</span>
        </span>
        <span className="me-name">{shortName(name)}</span>
        <span className={`me-caret ${open ? 'chev-open' : ''}`} aria-hidden />
      </button>
      {open ? (
        <div className="pop pop-right" role="menu">
          <div className="pop-who">
            <span className="avatar avatar-lg" aria-hidden>
              <span className="avatar-core">{name.slice(0, 1).toUpperCase()}</span>
            </span>
            <span className="min-w-0">
              <strong className="block truncate">{name}</strong>
              <span className="block truncate text-xs">{user?.email}</span>
            </span>
          </div>
          <button
            type="button"
            role="menuitem"
            className="pop-item"
            onClick={() => {
              setOpen(false)
              navigate('/app/members')
            }}
          >
            <Icon animation={userPlus} size={18} />
            {t('shell.addMember')}
          </button>
          <button
            type="button"
            role="menuitem"
            className="pop-item"
            onClick={() => {
              window.localStorage.setItem(LANGUAGE_KEY, next)
              void i18n.changeLanguage(next)
            }}
          >
            <Icon animation={globe} size={18} />
            {t('nav.language')}
            <span className="pop-aside">{i18n.language.toUpperCase()}</span>
          </button>
          <button type="button" role="menuitem" className="pop-item" onClick={toggle}>
            <Icon animation={theme === 'dark' ? sun : moon} size={18} key={theme} />
            {t('nav.theme')}
            <span className="pop-aside">{theme === 'dark' ? t('nav.dark') : t('nav.light')}</span>
          </button>
          <ShortcutsList />
          <button
            type="button"
            role="menuitem"
            className="pop-item pop-danger"
            onClick={() => {
              void signOut().finally(() => navigate('/login', { replace: true }))
            }}
          >
            <Icon animation={logOut} size={18} />
            {t('nav.signOut')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
