import { useEffect, useState } from 'react'

const KEY = 'theme'
const EVENT = 'themechange'

// 'light' or 'dark'. A saved choice wins, otherwise follow the device setting.
export const getTheme = () => {
  const saved = localStorage.getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const applyTheme = (theme) => {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export const setTheme = (theme) => {
  localStorage.setItem(KEY, theme)
  applyTheme(theme)
  window.dispatchEvent(new Event(EVENT))
}

export const useTheme = () => {
  const [theme, setLocal] = useState(getTheme)
  useEffect(() => {
    const sync = () => setLocal(getTheme())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return [theme, (next) => setTheme(next ?? (theme === 'dark' ? 'light' : 'dark'))]
}
