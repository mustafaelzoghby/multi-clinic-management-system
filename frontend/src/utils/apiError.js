import i18n from '../i18n'
import { toast } from 'react-toastify'

// Backend messages arrive in English regardless of the site language.
// This maps each known message to the active language; unknown ones get a
// generic translated error instead of leaking raw English text.
const normalize = (msg) =>
    String(msg).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

export const translateApiMessage = (message) => {
    if (!message) return i18n.t('apiErrors.generic')
    const key = 'apiErrors.' + normalize(message)
    const translated = i18n.t(key)
    return translated === key ? i18n.t('apiErrors.generic') : translated
}

// For axios catch blocks: prefers the backend message, falls back to the
// axios error (e.g. "Network Error"), both translated. fallbackKey is used
// when neither exists.
export const toastApiError = (error, fallbackKey) => {
    const msg = error?.response?.data?.message || error?.message
    if (!msg && fallbackKey) return toast.error(i18n.t(fallbackKey))
    toast.error(translateApiMessage(msg))
}
