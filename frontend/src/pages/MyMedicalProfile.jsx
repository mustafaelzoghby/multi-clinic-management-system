import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const MyMedicalProfile = () => {
    const { backendUrl, token } = useContext(AppContext)
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)

    const fetchMyMedicalProfile = async () => {
        const authToken = localStorage.getItem('token') || token
        if (!authToken) {
            toast.error(t('medical.loginToView'))
            return navigate('/login')
        }

        try {
            setLoading(true)
            const headers = {
                token: authToken,
                Authorization: `Bearer ${authToken}`
            }

            const { data } = await axios.get(backendUrl + '/api/medical-profile/me', { headers })

            if (data.success) {
                setProfile(data.profile)
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchMyMedicalProfile()
    }, [backendUrl, token])

    const renderChips = (items, emptyText = t('medical.noneReported')) => {
        if (!items || items.length === 0) {
            return <span className='text-gray-400 italic'>{emptyText}</span>
        }
        return (
            <div className='flex flex-wrap gap-1.5'>
                {items.map((item, index) => (
                    <span
                        key={index}
                        className='px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-medium'
                    >
                        {item}
                    </span>
                ))}
            </div>
        )
    }

    return (
        <div className='max-w-lg flex flex-col gap-4 text-sm pt-5'>
            <div className='flex items-center justify-between pb-2 border-b flex-wrap gap-2'>
                <p className='text-2xl font-medium text-[#262626]'>{t('medical.heading')}</p>
                <div className='flex items-center gap-2'>
                    <button
                        onClick={() => navigate('/my-prescriptions')}
                        className='text-xs px-3 py-1 bg-[#EAEFFF] text-primary border border-primary/30 rounded-full hover:bg-primary hover:text-white transition-all cursor-pointer'
                    >
                        {t('medical.myPrescriptions')}
                    </button>
                    <button
                        onClick={() => navigate('/my-follow-ups')}
                        className='text-xs px-3 py-1 bg-[#EAEFFF] text-primary border border-primary/30 rounded-full hover:bg-primary hover:text-white transition-all cursor-pointer'
                    >
                        {t('medical.myFollowUps')}
                    </button>
                    <span className='text-xs px-2.5 py-1 bg-gray-100 text-gray-600 rounded border'>{t('medical.readOnly')}</span>
                </div>
            </div>

            {loading ? (
                <p className='py-8 text-center text-gray-500'>{t('medical.loading')}</p>
            ) : !profile ? (
                <div className='p-6 border rounded-lg bg-gray-50 text-center space-y-2 mt-4'>
                    <p className='text-gray-700 font-medium text-base'>{t('medical.none')}</p>
                    <p className='text-gray-500 text-xs leading-relaxed'>
                        {t('medical.noneHint')}
                    </p>
                </div>
            ) : (
                <div className='space-y-6 mt-2'>
                    {/* General Medical Section */}
                    <div>
                        <p className='text-gray-600 underline font-medium'>{t('medical.generalInfo')}</p>
                        <div className='grid grid-cols-[1fr_2fr] gap-y-3 mt-3 text-gray-700'>
                            <p className='font-medium'>{t('medical.bloodGroup')}</p>
                            <p className='text-gray-900 font-semibold'>{profile.bloodGroup || t('medical.notSpecified')}</p>

                            <p className='font-medium'>{t('medical.allergies')}</p>
                            <div>{renderChips(profile.allergies, t('medical.noAllergies'))}</div>

                            <p className='font-medium'>{t('medical.currentMeds')}</p>
                            <div>{renderChips(profile.currentMedications, t('medical.none2'))}</div>

                            <p className='font-medium'>{t('medical.chronic')}</p>
                            <div>{renderChips(profile.chronicConditions, t('medical.none2'))}</div>
                        </div>
                    </div>

                    <hr className='bg-[#ADADAD] h-[1px] border-none' />

                    {/* Eye History Section */}
                    <div>
                        <p className='text-[#797979] underline font-medium'>{t('medical.eyeHistory')}</p>
                        <div className='grid grid-cols-[1fr_2fr] gap-y-3 mt-3 text-gray-700'>
                            <p className='font-medium'>{t('medical.prevSurgeries')}</p>
                            <div>{renderChips(profile.previousEyeSurgery, t('medical.none2'))}</div>

                            <p className='font-medium'>{t('medical.familyHistory')}</p>
                            <p className='text-gray-800'>{profile.familyEyeHistory || t('medical.noneReported')}</p>
                        </div>
                    </div>

                    <hr className='bg-[#ADADAD] h-[1px] border-none' />

                    {/* Emergency Contact & Notes */}
                    <div>
                        <p className='text-gray-600 underline font-medium'>{t('medical.emergency')}</p>
                        <div className='grid grid-cols-[1fr_2fr] gap-y-3 mt-3 text-gray-700'>
                            <p className='font-medium'>{t('medical.emergencyContact')}</p>
                            {profile.emergencyContact && (profile.emergencyContact.name || profile.emergencyContact.phone) ? (
                                <p className='text-gray-900'>
                                    {profile.emergencyContact.name || 'N/A'}{' '}
                                    {profile.emergencyContact.phone ? `(${profile.emergencyContact.phone})` : ''}
                                </p>
                            ) : (
                                <p className='text-gray-400 italic'>{t('medical.notProvided')}</p>
                            )}

                            <p className='font-medium'>{t('medical.notes')}</p>
                            <p className='text-gray-800 leading-relaxed'>{profile.generalNotes || t('medical.none2')}</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default MyMedicalProfile
