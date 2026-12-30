import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './en.ts'
import { vi } from './vi.ts'

export const LANGUAGE_KEY = 'kdata.lang'
export type Language = 'vi' | 'en'

const initial = (): Language => {
  const saved = window.localStorage.getItem(LANGUAGE_KEY)
  if (saved === 'vi' || saved === 'en') return saved
  return window.navigator.language.toLowerCase().startsWith('vi') ? 'vi' : 'en'
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, vi: { translation: vi } },
  lng: initial(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
