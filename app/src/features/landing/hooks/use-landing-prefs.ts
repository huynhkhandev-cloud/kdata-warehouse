import { useCallback, useContext, useEffect, useState } from 'react'
import { THEME_KEY, ThemeContext, type Theme } from '../../../app/providers/theme-provider.tsx'
import i18n, { LANGUAGE_KEY } from '../../../lib/i18n/index.ts'
import { KW_COPY, type Locale } from '../i18n/kworks-copy.ts'

export type ThemeMode = Theme

function readInitialStandaloneTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light'
  const stored = window.localStorage.getItem(THEME_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
  }
  return 'light'
}

function readInitialLocale(): Locale {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem(LANGUAGE_KEY)
    if (stored === 'vi' || stored === 'en') return stored
  }
  const active = i18n.language?.toLowerCase() ?? ''
  if (active.startsWith('en')) return 'en'
  if (active.startsWith('vi')) return 'vi'
  return 'vi'
}

export function useLandingPrefs() {
  const themeCtx = useContext(ThemeContext)
  const [standaloneTheme, setStandaloneTheme] = useState<ThemeMode>(readInitialStandaloneTheme)
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale)

  const theme: ThemeMode = themeCtx ? themeCtx.theme : standaloneTheme

  useEffect(() => {
    if (themeCtx) return
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = standaloneTheme
    }
    window.localStorage.setItem(THEME_KEY, standaloneTheme)
  }, [standaloneTheme, themeCtx])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
      document.title = KW_COPY[locale].metaTitle
    }
    window.localStorage.setItem(LANGUAGE_KEY, locale)
    if (i18n.language !== locale) {
      void i18n.changeLanguage(locale)
    }
  }, [locale])

  const toggleTheme = useCallback(() => {
    if (themeCtx) {
      themeCtx.toggle()
    } else {
      setStandaloneTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
    }
  }, [themeCtx])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
  }, [])

  return {
    theme,
    toggleTheme,
    locale,
    setLocale,
    copy: KW_COPY[locale],
  }
}
