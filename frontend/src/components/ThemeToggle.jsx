import React from 'react'
import { useTranslation } from 'react-i18next'
import { FiMoon, FiSun } from 'react-icons/fi'
import { useTheme } from '../utils/theme'

// Light/dark switch used next to the language dropdown in every top bar.
const ThemeToggle = ({ className = '' }) => {
  const { t } = useTranslation()
  const [theme, toggle] = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? t('common.lightMode') : t('common.darkMode')
  return (
    <button
      type='button'
      onClick={() => toggle()}
      aria-label={label}
      title={label}
      className={`shrink-0 w-8 h-8 rounded-full border border-gray-300 bg-white text-gray-700 flex items-center justify-center hover:bg-gray-50 transition-all ${className}`}
    >
      {isDark ? <FiSun className='text-sm' /> : <FiMoon className='text-sm' />}
    </button>
  )
}

export default ThemeToggle
