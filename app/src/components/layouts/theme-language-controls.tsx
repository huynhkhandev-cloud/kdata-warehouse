import { useTranslation } from 'react-i18next'
import moon from 'react-useanimations/lib/moon'
import sun from 'react-useanimations/lib/sun'
import globe from 'react-useanimations/lib/globe'
import { useTheme } from '../../app/providers/theme-provider.tsx'
import { LANGUAGE_KEY, type Language } from '../../lib/i18n/index.ts'
import { Icon } from '../ui/icon.tsx'

export function ThemeLanguageControls() {
  const { t, i18n } = useTranslation()
  const { theme, toggle } = useTheme()
  const next: Language = i18n.language === 'vi' ? 'en' : 'vi'
  const switchLanguage = () => {
    window.localStorage.setItem(LANGUAGE_KEY, next)
    void i18n.changeLanguage(next)
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="d-btn d-btn-quiet flex items-center gap-1"
        onClick={switchLanguage}
        aria-label={t('nav.language')}
      >
        <Icon animation={globe} size={18} />
        {i18n.language.toUpperCase()}
      </button>
      <button
        type="button"
        className="d-btn d-btn-quiet flex items-center gap-1"
        onClick={toggle}
        aria-label={t('nav.theme')}
      >
        <Icon animation={theme === 'dark' ? sun : moon} size={18} key={theme} />
        {theme === 'dark' ? t('nav.light') : t('nav.dark')}
      </button>
    </div>
  )
}
