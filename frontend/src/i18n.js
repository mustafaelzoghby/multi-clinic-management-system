import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './i18n/en.json'
import ar from './i18n/ar.json'
import fr from './i18n/fr.json'
import de from './i18n/de.json'
import it from './i18n/it.json'
import es from './i18n/es.json'

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'it', label: 'Italiano' },
  { code: 'es', label: 'Español' },
]

const stored = localStorage.getItem('lang')
const initial = LANGUAGES.some((l) => l.code === stored) ? stored : 'en'

export const applyDirection = (lng) => {
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.lang = lng
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
    fr: { translation: fr },
    de: { translation: de },
    it: { translation: it },
    es: { translation: es },
  },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnEmptyString: false,
})

applyDirection(i18n.language)
i18n.on('languageChanged', (lng) => {
  localStorage.setItem('lang', lng)
  applyDirection(lng)
})

export default i18n
