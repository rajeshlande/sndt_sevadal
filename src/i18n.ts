import { createI18n } from 'vue-i18n'
import en from '@/locales/en.json'
import mr from '@/locales/mr.json'
import hi from '@/locales/hi.json'

export type AppLocale = 'en' | 'mr' | 'hi'

export const SUPPORTED_LOCALES: AppLocale[] = ['en', 'mr', 'hi']
const STORAGE_KEY = 'sevadal-locale'

function initialLocale(): AppLocale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && SUPPORTED_LOCALES.includes(stored as AppLocale)) {
      return stored as AppLocale
    }
  } catch {
    // localStorage unavailable (SSR/tests) — fall through
  }
  return 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale(),
  fallbackLocale: 'en',
  messages: { en, mr, hi }
})

export function setLocale(locale: AppLocale): void {
  i18n.global.locale.value = locale
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // persisting is best-effort
  }
}
