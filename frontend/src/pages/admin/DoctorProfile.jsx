import React, { useContext, useEffect, useState } from 'react'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'
import { toast } from 'react-toastify'
import axios from 'axios'
import { FiEdit2, FiCheck, FiX, FiMail, FiLock, FiDollarSign, FiMapPin, FiInfo } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import PaymentHandlesEditor, { toHandleMap, fromHandleMap } from '../../components/PaymentHandlesEditor'
import { toastApiError, translateApiMessage } from '../../utils/apiError'

const DoctorProfile = () => {
    const { dToken, profileData, setProfileData, getProfileData } = useContext(DoctorContext)
    const { backendUrl } = useContext(AppContext)
    const [isEdit, setIsEdit] = useState(false)
    const [password, setPassword] = useState('')
    const { t } = useTranslation()

    const [payHandles, setPayHandles] = useState({})
    useEffect(() => { setPayHandles(toHandleMap(profileData && profileData.paymentMethods)) }, [profileData && profileData.paymentMethods, isEdit])

    const updateProfile = async () => {
        const token = dToken || localStorage.getItem('dToken')
        try {
            const updateData = {
                name: profileData.name,
                email: profileData.email,
                address: profileData.address,
                fees: profileData.fees,
                currency: profileData.currency || 'EGP',
                about: profileData.about,
                paymentMethods: fromHandleMap(payHandles),
                available: profileData.available,
            }

            if (password.trim() !== '') {
                updateData.password = password.trim()
            }

            const headers = {
                dToken: token,
                Authorization: `Bearer ${token}`
            }

            const { data } = await axios.put(backendUrl + '/api/doctor/update-profile', updateData, { headers })

            if (data.success) {
                toast.success(data.message || t('docProfile.updated'))
                setIsEdit(false)
                setPassword('')
                getProfileData()
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            toastApiError(error)
            console.log(error)
        }
    }

    useEffect(() => {
        if (dToken) {
            getProfileData()
        }
    }, [dToken])

    if (!profileData) {
        return (
            <div className='p-8 text-center text-gray-500 text-sm'>
                {t('docProfile.loading')}
            </div>
        )
    }

    return (
        <div className='p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl'>
            {/* Header */}
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                <div>
                    <h1 className='text-2xl font-bold text-gray-800'>{t('docProfile.heading')}</h1>
                    <p className='text-xs text-gray-500 mt-0.5'>{t('docProfile.subheading')}</p>
                </div>
                <div>
                    {isEdit ? (
                        <div className='flex items-center gap-2'>
                            <button
                                onClick={updateProfile}
                                className='px-5 py-2 bg-primary hover:bg-primary/90 text-white text-xs font-semibold rounded-full transition-all cursor-pointer flex items-center gap-1.5 shadow-sm'
                            >
                                <FiCheck className='text-sm' />
                                <span>{t('docProfile.save')}</span>
                            </button>
                            <button
                                onClick={() => { setIsEdit(false); setPassword(''); getProfileData() }}
                                className='px-4 py-2 border border-gray-300 text-gray-600 hover:bg-gray-100 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1'
                            >
                                <FiX className='text-sm' />
                                <span>{t('docProfile.cancel')}</span>
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsEdit(true)}
                            className='px-5 py-2 border border-primary text-primary hover:bg-primary hover:text-white rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5'
                        >
                            <FiEdit2 className='text-xs' />
                            <span>{t('docProfile.edit')}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Profile Content */}
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
                {/* Left Column: Avatar & Summary Card */}
                <div className='bg-white border border-[#C9D8FF] rounded-xl p-6 shadow-sm flex flex-col items-center text-center space-y-4'>
                    <div className='relative'>
                        {profileData.image ? (
                            <img
                                className='w-36 h-36 rounded-full object-cover object-top border-4 border-primary/10 shadow-sm bg-[#EAEFFF]'
                                src={profileData.image}
                                alt={profileData.name}
                            />
                        ) : (
                            // no photo: show the doctor's initial, centered in the circle
                            <div
                                aria-label={profileData.name}
                                className='w-36 h-36 rounded-full border-4 border-primary/10 shadow-sm bg-[#EAEFFF] flex items-center justify-center text-5xl font-semibold text-primary select-none'
                            >
                                {(profileData.name || '?').trim().charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>

                    <div>
                        <h2 className='text-xl font-bold text-gray-800'>{profileData.name}</h2>
                        <p className='text-xs font-semibold text-primary mt-1'>
                            {profileData.degree} - {profileData.speciality}
                        </p>
                    </div>

                    <div className='flex items-center gap-2 flex-wrap justify-center'>
                        {profileData.experience && (
                            <span className='px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium border border-gray-200'>
                                {t('docProfile.experienceSuffix', { experience: profileData.experience })}
                            </span>
                        )}
                        <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                                profileData.available
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-gray-100 text-gray-600 border-gray-200'
                            }`}
                        >
                            {profileData.available ? t('common.available') : t('docProfile.unavailable')}
                        </span>
                    </div>

                    {isEdit && (
                        <div className='w-full pt-3 border-t text-left'>
                            <label className='flex items-center gap-2 cursor-pointer text-xs font-medium text-gray-700'>
                                <input
                                    type='checkbox'
                                    checked={profileData.available}
                                    onChange={(e) => setProfileData((prev) => ({ ...prev, available: e.target.checked }))}
                                    className='rounded text-primary focus:ring-primary w-4 h-4'
                                />
                                <span>{t('docProfile.accepting')}</span>
                            </label>
                        </div>
                    )}
                </div>

                {/* Right Column: Details & Edit Form */}
                <div className='lg:col-span-2 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6'>
                    {/* Basic Info */}
                    <div className='space-y-4'>
                        <p className='text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5'>
                            <FiInfo /> {t('docProfile.basicInfo')}
                        </p>
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                            <div>
                                <label className='block text-xs font-medium text-gray-600 mb-1'>{t('addRec.fullName')}</label>
                                {isEdit ? (
                                    <input
                                        type='text'
                                        className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                        value={profileData.name}
                                        onChange={(e) => setProfileData((prev) => ({ ...prev, name: e.target.value }))}
                                    />
                                ) : (
                                    <p className='text-sm font-semibold text-gray-800 py-1.5'>{profileData.name}</p>
                                )}
                            </div>

                            <div>
                                <label className='block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1'>
                                    <FiDollarSign className='text-gray-400' /> {t('docProfile.fee')}
                                </label>
                                {isEdit ? (
                                    <input
                                        type='number'
                                        className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                        value={profileData.fees}
                                        onChange={(e) => setProfileData((prev) => ({ ...prev, fees: e.target.value }))}
                                    />
                                ) : (
                                    <p className='text-sm font-semibold text-gray-800 py-1.5'>
                                        {profileData.currency || 'EGP'} {profileData.fees}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className='block text-xs font-medium text-gray-600 mb-1'>{t('settings.currencyLabel')}</label>
                                {isEdit ? (
                                    <input
                                        type='text'
                                        maxLength={12}
                                        className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                        value={profileData.currency || 'EGP'}
                                        onChange={(e) => setProfileData((prev) => ({ ...prev, currency: e.target.value }))}
                                    />
                                ) : (
                                    <p className='text-sm font-semibold text-gray-800 py-1.5'>
                                        {profileData.currency || 'EGP'}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Payment apps */}
                    <div className='space-y-4'>
                        <p className='text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5'>
                            <FiDollarSign /> {t('payments.myTitle')}
                        </p>
                        <p className='text-xs text-gray-400'>{t('payments.myHint')}</p>
                        <PaymentHandlesEditor value={payHandles} onChange={setPayHandles} disabled={!isEdit} />
                    </div>

                    {/* Contact & Security */}
                    <div className='space-y-4'>
                        <p className='text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5'>
                            <FiMail /> {t('docProfile.credentials')}
                        </p>
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                            <div>
                                <label className='block text-xs font-medium text-gray-600 mb-1'>{t('addRec.email')}</label>
                                {isEdit ? (
                                    <input
                                        type='email'
                                        className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                        value={profileData.email || ''}
                                        onChange={(e) => setProfileData((prev) => ({ ...prev, email: e.target.value }))}
                                    />
                                ) : (
                                    <p className='text-sm text-gray-800 py-1.5'>{profileData.email || t('common.na')}</p>
                                )}
                            </div>

                            {isEdit && (
                                <div>
                                    <label className='block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1'>
                                        <FiLock className='text-gray-400' /> {t('docProfile.newPassword')}
                                    </label>
                                    <input
                                        type='password'
                                        placeholder={t('docProfile.passwordPh')}
                                        className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Clinic Address */}
                    <div className='space-y-4'>
                        <p className='text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5'>
                            <FiMapPin /> {t('docProfile.practiceAddress')}
                        </p>
                        {isEdit ? (
                            <div className='space-y-2'>
                                <input
                                    type='text'
                                    placeholder={t('docProfile.address1Ph')}
                                    className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                    value={profileData.address?.line1 || ''}
                                    onChange={(e) => setProfileData((prev) => ({ ...prev, address: { ...prev.address, line1: e.target.value } }))}
                                />
                                <input
                                    type='text'
                                    placeholder={t('docProfile.address2Ph')}
                                    className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                    value={profileData.address?.line2 || ''}
                                    onChange={(e) => setProfileData((prev) => ({ ...prev, address: { ...prev.address, line2: e.target.value } }))}
                                />
                            </div>
                        ) : (
                            <p className='text-sm text-gray-700 leading-relaxed'>
                                {profileData.address?.line1 || ''} {profileData.address?.line2 || ''}
                            </p>
                        )}
                    </div>

                    {/* About / Bio */}
                    <div className='space-y-4'>
                        <p className='text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-2'>
                            {t('docProfile.about')}
                        </p>
                        {isEdit ? (
                            <textarea
                                rows='4'
                                className='w-full border border-gray-300 rounded-lg p-3 text-xs focus:outline-none focus:border-primary resize-none'
                                value={profileData.about || ''}
                                onChange={(e) => setProfileData((prev) => ({ ...prev, about: e.target.value }))}
                            />
                        ) : (
                            <p className='text-xs text-gray-600 leading-relaxed'>
                                {profileData.about || t('docProfile.noBio')}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default DoctorProfile
