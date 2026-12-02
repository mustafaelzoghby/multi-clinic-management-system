import React from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'
import { assets } from '../assets/assets'

// Compact language dropdown used in the patient navbar and the admin/staff top bars.
// The chevron is a real element (not a CSS background data-URI, which Tailwind
// cannot generate) so it always renders, aligned like the Portals dropdown.
const LanguageSwitcher = ({ className = '' }) => {
  const { i18n, t } = useTranslation()
  return (
    <div className={`relative shrink-0 ${className}`}>
      <select
        aria-label={t('common.language')}
        value={i18n.language}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        className='appearance-none border border-gray-300 rounded-full bg-white text-gray-700 text-xs py-1.5 cursor-pointer focus:outline-none pl-3 pr-7 rtl:pl-7 rtl:pr-3 w-full min-w-[5.5rem]'
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>{l.label}</option>
        ))}
      </select>
      <img
        src={assets.dropdown_icon}
        alt=''
        aria-hidden='true'
        className='w-2.5 pointer-events-none absolute top-1/2 -translate-y-1/2 right-2.5 rtl:right-auto rtl:left-2.5'
      />
    </div>
  )
}

export default LanguageSwitcher
