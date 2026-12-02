import React, { useContext, useEffect } from 'react'
import { assets } from '../../assets/assets'
import { DoctorContext } from '../../context/DoctorContext'
import { useNavigate } from 'react-router-dom'
import { FiLogOut, FiUser } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../LanguageSwitcher'
import ThemeToggle from '../ThemeToggle'

const DoctorNavbar = () => {
    const { dToken, setDToken, profileData, getProfileData } = useContext(DoctorContext)
    const { t } = useTranslation()
    const navigate = useNavigate()

    useEffect(() => {
        if (dToken && !profileData && getProfileData) {
            getProfileData()
        }
    }, [dToken, profileData, getProfileData])

    const logout = () => {
        if (dToken) {
            setDToken('')
            localStorage.removeItem('dToken')
        }
        navigate('/admin/login')
    }

    return (
        <header className='sticky top-0 z-30 flex justify-between items-center px-4 sm:px-8 py-3.5 border-b border-gray-200 bg-white/95 backdrop-blur-md shadow-xs'>
            {/* Left: Logo & Role Badge */}
            <div className='flex items-center gap-2.5 sm:gap-3.5'>
                <img
                    onClick={() => navigate('/doctor-dashboard')}
                    className='w-28 sm:w-36 h-auto cursor-pointer hover:opacity-90 transition-opacity'
                    src={assets.clinovaLogo}
                    alt='Clinova Logo'
                />
                <span className='px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold tracking-wide border bg-blue-50 text-primary border-blue-200 capitalize'>
                    {t('navbar.doctorPortal')}
                </span>
            </div>

            {/* Right: Profile & Logout */}
            <div className='flex items-center gap-2.5 sm:gap-4'>
                <LanguageSwitcher />
                <ThemeToggle />
                <div className='flex items-center gap-2 text-left'>
                    {profileData && profileData.image ? (
                        <img
                            src={profileData.image}
                            alt={profileData.name || 'Doctor'}
                            className='w-8 h-8 rounded-full object-cover object-top border border-primary/20 shrink-0 shadow-xs'
                        />
                    ) : (
                        <div className='w-8 h-8 rounded-full bg-blue-50 text-primary flex items-center justify-center border border-blue-200 font-semibold text-xs shadow-xs shrink-0'>
                            {profileData?.name ? profileData.name.charAt(0).toUpperCase() : <FiUser className='text-sm' />}
                        </div>
                    )}
                    <div className='hidden sm:block leading-tight'>
                        <p className='text-xs font-semibold text-gray-800 truncate max-w-[130px]'>
                            {profileData?.name || t('navbar.doctorFallback')}
                        </p>
                        <p className='text-[10px] text-gray-500 truncate max-w-[130px]'>
                            {profileData?.speciality || t('navbar.specialistFallback')}
                        </p>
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

export default DoctorNavbar
