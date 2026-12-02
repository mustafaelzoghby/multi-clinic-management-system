import React, { useContext } from 'react'
import { assets } from '../../assets/assets'
import { DoctorContext } from '../../context/DoctorContext'
import { AdminContext } from '../../context/AdminContext'
import { useNavigate } from 'react-router-dom'
import { FiLogOut, FiShield } from 'react-icons/fi'
import DoctorNavbar from './DoctorNavbar'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../LanguageSwitcher'
import ThemeToggle from '../ThemeToggle'

const AdminNavbar = () => {
    const { dToken } = useContext(DoctorContext)
    const { t } = useTranslation()
    const { aToken, setAToken } = useContext(AdminContext)

    const navigate = useNavigate()

    // If logged in as Doctor, render the dedicated DoctorNavbar
    if (dToken && !aToken) {
        return <DoctorNavbar />
    }

    const logout = () => {
        if (aToken) {
            setAToken('')
            localStorage.removeItem('aToken')
        }
        navigate('/admin/login')
    }

    return (
        <header className='sticky top-0 z-30 flex justify-between items-center px-4 sm:px-8 py-3.5 border-b border-gray-200 bg-white/95 backdrop-blur-md shadow-xs'>
            {/* Left: Logo & Role Badge */}
            <div className='flex items-center gap-2.5 sm:gap-3.5'>
                <img
                    onClick={() => navigate('/admin-dashboard')}
                    className='w-28 sm:w-36 h-auto cursor-pointer hover:opacity-90 transition-opacity'
                    src={assets.clinovaLogo}
                    alt='Clinova Logo'
                />
                <span className='px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold tracking-wide border bg-purple-50 text-purple-700 border-purple-200 capitalize'>
                    {t('navbar.adminPortal')}
                </span>
            </div>

            {/* Right: Admin Profile & Logout */}
            <div className='flex items-center gap-2.5 sm:gap-4'>
                <LanguageSwitcher />
                <ThemeToggle />
                <div className='flex items-center gap-2 text-left'>
                    <div className='w-8 h-8 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center border border-purple-200 font-semibold text-xs shadow-xs shrink-0'>
                        <FiShield className='text-xs' />
                    </div>
                    <div className='hidden sm:block leading-tight'>
                        <p className='text-xs font-semibold text-gray-800'>{t('navbar.administrator')}</p>
                        <p className='text-[10px] text-gray-500'>{t('navbar.superAdmin')}</p>
                    </div>
                </div>

                <button
                    onClick={logout}
                    className='flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-medium px-3.5 sm:px-5 py-2 rounded-full transition-all shadow-xs cursor-pointer'
                >
                    <FiLogOut className='text-sm' />
                    <span className='hidden sm:inline'>{t('navbar.logout')}</span>
                </button>
            </div>
        </header>
    )
}

export default AdminNavbar
