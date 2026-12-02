import React, { useContext, useState } from 'react'
import { assets } from '../assets/assets'
import { NavLink, useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { FiExternalLink } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher'
import ThemeToggle from './ThemeToggle'

// Doctor/admin login lives in this same app; set VITE_ADMIN_PORTAL_URL only if you host it elsewhere
const doctorPortalUrl = import.meta.env.VITE_ADMIN_PORTAL_URL || '/admin/login'

const Navbar = () => {
  const navigate = useNavigate()
  const [showMenu, setShowMenu] = useState(false)
  const { token, setToken, userData } = useContext(AppContext)
  const { t } = useTranslation()

  const logout = () => {
    localStorage.removeItem('token')
    setToken(false)
    navigate('/login')
  }

  return (
    <div className='flex items-center justify-between text-sm py-4 mb-5 border-b border-b-[#ADADAD]'>
      <img onClick={() => navigate('/')} className='w-32 sm:w-44 h-10 object-contain object-left shrink min-w-0 cursor-pointer' src={assets.clinovaLogo} alt="" />

      {/* Main Navigation Links */}
      <ul className='lg:flex items-center gap-4 font-medium hidden'>
        <NavLink to='/' >
          <li className='py-1 whitespace-nowrap'>{t('nav.home')}</li>
          <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden' />
        </NavLink>
        <NavLink to='/our-doctor' >
          <li className='py-1 whitespace-nowrap'>{t('nav.doctors')}</li>
          <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden' />
        </NavLink>
        <NavLink to='/book-appointment-request' >
          <li className='py-1 whitespace-nowrap'>{t('nav.request')}</li>
          <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden' />
        </NavLink>
        <NavLink to='/about' >
          <li className='py-1 whitespace-nowrap'>{t('nav.about')}</li>
          <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden' />
        </NavLink>
        <NavLink to='/contact' >
          <li className='py-1 whitespace-nowrap'>{t('nav.contact')}</li>
          <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden' />
        </NavLink>
      </ul>

      <div className='flex items-center gap-2 sm:gap-4 shrink-0'>
        <LanguageSwitcher />
        <ThemeToggle />

        {/* Unified Portals Dropdown */}
        <div className='relative group cursor-pointer'>
          <button className='border border-gray-300 text-gray-700 px-3 py-1.5 rounded-full text-xs font-medium hover:bg-gray-50 flex items-center gap-1.5 transition-all'>
            {t('nav.portals')} <img className='w-2.5' src={assets.dropdown_icon} alt="" />
          </button>
          <div className='absolute right-0 rtl:right-auto rtl:left-0 top-full pt-2 text-sm font-medium text-gray-600 z-30 hidden group-hover:block'>
            <div className='min-w-44 bg-white border shadow-lg rounded-lg flex flex-col p-2 gap-1'>
              <NavLink to='/login' className='hover:bg-gray-100 p-2 rounded text-xs text-gray-700 flex items-center justify-between'>
                {t('nav.patientLogin')}
              </NavLink>
              <NavLink to='/staff/login' className='hover:bg-gray-100 p-2 rounded text-xs text-gray-700 flex items-center justify-between'>
                {t('nav.receptionistPortal')}
              </NavLink>
              <a
                href={doctorPortalUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='hover:bg-gray-100 p-2 rounded text-xs text-gray-700 flex items-center justify-between font-medium text-primary'
              >
                {t('nav.doctorPortal')} <FiExternalLink className='text-[11px] text-gray-400' />
              </a>
            </div>
          </div>
        </div>

        {/* Patient Account Dropdown / Login Button */}
        {
          token && userData
            ? <div className='flex items-center gap-2 cursor-pointer group relative'>
              <img className='w-8 rounded-full' src={userData.image} alt="" />
              <img className='w-2.5' src={assets.dropdown_icon} alt="" />
              <div className='absolute top-0 right-0 rtl:right-auto rtl:left-0 pt-14 text-base font-medium text-gray-600 z-20 hidden group-hover:block'>
                <div className='min-w-48 bg-gray-50 rounded flex flex-col gap-4 p-4 shadow-md border'>
                  <p onClick={() => navigate('/my-profile')} className='hover:text-black cursor-pointer'>{t('nav.myProfile')}</p>
                  <p onClick={() => navigate('/my-appointment-requests')} className='hover:text-black cursor-pointer'>{t('nav.myRequests')}</p>
                  <p onClick={() => navigate('/my-appointments')} className='hover:text-black cursor-pointer'>{t('nav.myAppointments')}</p>
                  <p onClick={() => navigate('/my-medical-profile')} className='hover:text-black cursor-pointer'>{t('nav.medicalProfile')}</p>
                  <p onClick={logout} className='hover:text-black cursor-pointer border-t pt-2 text-red-600'>{t('nav.logout')}</p>
                </div>
              </div>
            </div>
            : <button onClick={() => navigate('/login')} className='bg-primary text-white px-6 py-2 rounded-full font-light text-xs whitespace-nowrap hidden lg:block'>{t('nav.createAccount')}</button>
        }
        <img onClick={() => setShowMenu(true)} className='w-6 lg:hidden icon-adapt' src={assets.menu_icon} alt="" />

        {/* Mobile Menu */}
        <div className={`lg:hidden ${showMenu ? 'fixed w-full' : 'h-0 w-0'} right-0 top-0 bottom-0 z-20 overflow-hidden bg-white transition-all`}>
          <div className='flex items-center justify-between px-5 py-6'>
            <img src={assets.clinovaLogo} className='w-36' alt="" />
            <img onClick={() => setShowMenu(false)} src={assets.cross_icon} className='w-7 cursor-pointer icon-adapt' alt="" />
          </div>
          <ul className='flex flex-col items-center gap-2 mt-5 px-5 text-lg font-medium'>
            <NavLink onClick={() => setShowMenu(false)} to='/'><p className='px-4 py-2 rounded full inline-block'>{t('nav.home')}</p></NavLink>
            <NavLink onClick={() => setShowMenu(false)} to='/our-doctor'><p className='px-4 py-2 rounded full inline-block'>{t('nav.doctors')}</p></NavLink>
            <NavLink onClick={() => setShowMenu(false)} to='/book-appointment-request'><p className='px-4 py-2 rounded full inline-block'>{t('nav.request')}</p></NavLink>
            <NavLink onClick={() => setShowMenu(false)} to='/about'><p className='px-4 py-2 rounded full inline-block'>{t('nav.about')}</p></NavLink>
            <NavLink onClick={() => setShowMenu(false)} to='/contact'><p className='px-4 py-2 rounded full inline-block'>{t('nav.contact')}</p></NavLink>

            <hr className='w-full my-2 border-gray-200' />
            <p className='text-xs font-bold text-gray-400 uppercase tracking-wider'>{t('nav.portals')}</p>
            <NavLink onClick={() => setShowMenu(false)} to='/login'><p className='text-sm text-gray-700 py-1'>{t('nav.patientLogin')}</p></NavLink>
            <NavLink onClick={() => setShowMenu(false)} to='/staff/login'><p className='text-sm text-gray-700 py-1'>{t('nav.receptionistPortal')}</p></NavLink>
            <a href={doctorPortalUrl} className='text-sm text-primary py-1 font-semibold flex items-center gap-1'>{t('nav.doctorPortal')} <FiExternalLink className='text-xs' /></a>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Navbar
