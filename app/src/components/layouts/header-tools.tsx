import { useTranslation } from 'react-i18next'
import moon from 'react-useanimations/lib/moon'
import sun from 'react-useanimations/lib/sun'
import { useTheme } from '../../app/providers/theme-provider.tsx'
import { LANGUAGE_KEY, type Language } from '../../lib/i18n/index.ts'
import { Icon } from '../ui/icon.tsx'
import { MOD } from './platform.ts'

/** Keycap-style language toggle showing the active code; one click swaps VI and EN. */
export function LanguageSwitch() {
  const { t, i18n } = useTranslation()
  const current: Language = i18n.language === 'en' ? 'en' : 'vi'
  const next: Language = current === 'vi' ? 'en' : 'vi'
  const label = `${t('nav.language')}: ${next.toUpperCase()}`
  return (
    <button
      type="button"
      className="tool-btn lang"
      aria-label={label}
      title={label}
      onClick={() => {
        window.localStorage.setItem(LANGUAGE_KEY, next)
        void i18n.changeLanguage(next)
      }}
    >
      {current.toUpperCase()}
    </button>
  )
}

export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggle } = useTheme()
  const label = `${t('nav.theme')}: ${theme === 'dark' ? t('nav.dark') : t('nav.light')}`
  return (
    <button type="button" className="tool-btn" onClick={toggle} aria-label={label} title={label}>
      <Icon animation={theme === 'dark' ? sun : moon} size={20} key={theme} />
    </button>
  )
}

/** Keyboard shortcuts the shell answers to, listed inside the account menu. */
export function ShortcutsList() {
  const { t } = useTranslation()
  const rows: readonly { keys: string[]; label: string }[] = [
    { keys: [MOD, 'K'], label: t('shell.keys.search') },
    { keys: ['/'], label: t('shell.keys.searchSlash') },
    { keys: ['⇧', MOD, 'S'], label: t('shell.keys.sidebar') },
  ]
  return (
    <div className="keys">
      <p className="pop-label">{t('shell.keys.title')}</p>
      {rows.map((r) => (
        <div key={r.label} className="keys-row">
          <span>{r.label}</span>
          <span className="keys-caps">
            {r.keys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
          </span>
        </div>
      ))}
    </div>
  )
}
