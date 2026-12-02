import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { FiArrowLeft } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const MyFollowUps = () => {
    const { backendUrl, token } = useContext(AppContext)
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()

    const [followUps, setFollowUps] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchMyFollowUps = async () => {
        const authToken = localStorage.getItem('token') || token
        if (!authToken) {
            toast.error(t('followups.loginToView'))
            return navigate('/login')
        }

        try {
            setLoading(true)
            const headers = {
                token: authToken,
                Authorization: `Bearer ${authToken}`
            }

            const { data } = await axios.get(backendUrl + '/api/visit/followups/mine', { headers })

            if (data.success) {
                setFollowUps(data.followUps || [])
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
        fetchMyFollowUps()
    }, [backendUrl, token])

    const formatDate = (dateStr) => {
        if (!dateStr) return t('common.na')
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'high':
                return <span className='px-2.5 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-700 border border-red-300'>{t('followups.high')}</span>
            case 'low':
                return <span className='px-2.5 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-600 border border-gray-300'>{t('followups.low')}</span>
            case 'normal':
            default:
                return <span className='px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 border border-blue-300'>{t('followups.normal')}</span>
        }
    }

    const getStatusBadge = (status) => {
        switch (status) {
            case 'scheduled':
                return <span className='px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 border border-blue-300'>{t('followups.scheduled')}</span>
            case 'completed':
                return <span className='px-2.5 py-0.5 text-xs font-semibold rounded-full bg-green-100 text-green-800 border border-green-300'>{t('followups.completed')}</span>
            case 'cancelled':
                return <span className='px-2.5 py-0.5 text-xs font-semibold rounded-full bg-gray-100 text-gray-700 border border-gray-300'>{t('followups.cancelled')}</span>
            case 'pending':
            default:
                return <span className='px-2.5 py-0.5 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 border border-yellow-300'>{t('followups.pending')}</span>
        }
    }

    return (
        <div className='max-w-4xl mx-auto'>
            <div className='flex items-center justify-between pb-3 mt-12 border-b'>
                <p className='text-lg font-medium text-gray-600'>{t('followups.heading')}</p>
                <button
                    onClick={() => navigate('/my-medical-profile')}
                    className='text-xs text-blue-600 hover:underline cursor-pointer flex items-center gap-1'
                >
                    <FiArrowLeft />
                    <span>{t('followups.backToMedical')}</span>
                </button>
            </div>

            {loading ? (
                <p className='py-8 text-center text-gray-500 text-sm'>{t('followups.loading')}</p>
            ) : followUps.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-12 gap-3 text-center'>
                    <p className='text-gray-500 font-medium'>{t('followups.none')}</p>
                    <p className='text-xs text-gray-400 max-w-sm'>
                        {t('followups.noneHint')}
                    </p>
                </div>
            ) : (
                <div className='divide-y divide-gray-200 mt-4'>
                    {followUps.map((item) => (
                        <div key={item._id} className='py-5 space-y-2'>
                            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
                                <div className='flex items-center gap-2 flex-wrap'>
                                    <p className='text-base font-semibold text-gray-800'>
                                        {t('followups.dueDate', { date: formatDate(item.dueDate) })}
                                    </p>
                                    {getPriorityBadge(item.priority)}
                                    {getStatusBadge(item.status)}
                                </div>
                                <p className='text-xs text-gray-500'>
                                    {t('followups.sourceVisit', { no: item.sourceVisitId?.visitNo || t('common.na'), date: formatDate(item.sourceVisitId?.visitDate) })}
                                </p>
                            </div>

                            <div className='text-sm text-gray-600 space-y-1'>
                                <p><span className='font-medium text-gray-700'>{t('followups.doctor')}</span> {item.doctorId?.name || t('followups.doctorFallback')} ({item.doctorId?.speciality || t('specialities.Ophthalmology')})</p>
                                <p><span className='font-medium text-gray-700'>{t('followups.clinicBranch')}</span> {item.branchId?.name || t('followups.clinicFallback')}</p>
                                {item.reason && <p><span className='font-medium text-gray-700'>{t('followups.reason')}</span> {item.reason}</p>}
                                {item.notes && (
                                    <div className='mt-2 p-2.5 bg-gray-50 border rounded text-xs text-gray-700'>
                                        <span className='font-semibold'>{t('followups.notes')}</span> {item.notes}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default MyFollowUps
