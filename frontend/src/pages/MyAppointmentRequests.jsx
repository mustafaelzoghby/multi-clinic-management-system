import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { FiPlus } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const MyAppointmentRequests = () => {
    const { backendUrl, token } = useContext(AppContext)
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()

    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchMyRequests = async () => {
        const authToken = localStorage.getItem('token') || token
        if (!authToken) {
            toast.error(t('requests.loginToView'))
            return navigate('/login')
        }

        try {
            setLoading(true)
            const headers = {
                token: authToken,
                Authorization: `Bearer ${authToken}`
            }

            const { data } = await axios.get(backendUrl + '/api/appointment-request/my-requests', { headers })

            if (data.success) {
                setRequests(data.requests || [])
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
        fetchMyRequests()
    }, [backendUrl, token])

    const getStatusBadge = (status) => {
        switch (status) {
            case 'approved':
                return (
                    <span className='px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 border border-green-300'>
                        {t('status.approved')}
                    </span>
                )
            case 'rejected':
                return (
                    <span className='px-3 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800 border border-red-300'>
                        {t('status.rejected')}
                    </span>
                )
            case 'pending':
            default:
                return (
                    <span className='px-3 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 border border-yellow-300'>
                        {t('status.pending')}
                    </span>
                )
        }
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return ''
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    return (
        <div>
            <div className='flex items-center justify-between pb-3 mt-12 border-b'>
                <p className='text-lg font-medium text-gray-600'>{t('requests.heading')}</p>
                <button
                    onClick={() => navigate('/book-appointment-request')}
                    className='bg-primary text-white text-xs px-4 py-2 rounded-full hover:bg-primary/90 transition-all cursor-pointer flex items-center gap-1.5'
                >
                    <FiPlus className='text-sm' />
                    <span>{t('requests.new')}</span>
                </button>
            </div>

            {loading ? (
                <p className='py-8 text-center text-gray-500 text-sm'>{t('requests.loading')}</p>
            ) : requests.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-12 gap-3 text-center'>
                    <p className='text-gray-500 font-medium'>{t('requests.none')}</p>
                    <p className='text-xs text-gray-400 max-w-sm'>{t('requests.noneHint')}</p>
                    <button
                        onClick={() => navigate('/book-appointment-request')}
                        className='bg-primary text-white text-sm px-6 py-2 rounded-full mt-2 hover:bg-primary/90 transition-all cursor-pointer'
                    >
                        {t('common.requestAppointment')}
                    </button>
                </div>
            ) : (
                <div className='divide-y divide-gray-200'>
                    {requests.map((item) => (
                        <div key={item._id} className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4'>
                            <div className='flex-1 text-sm text-[#5E5E5E] space-y-1'>
                                <div className='flex items-center gap-3'>
                                    <p className='text-[#262626] text-base font-semibold'>
                                        {item.branchId?.name || t('requests.clinicBranch')}
                                    </p>
                                    {getStatusBadge(item.status)}
                                </div>
                                {item.branchId?.address && (
                                    <p className='text-xs text-gray-500'>
                                        {typeof item.branchId.address === 'object'
                                            ? `${item.branchId.address.line1 || ''} ${item.branchId.address.line2 || ''}`
                                            : item.branchId.address}
                                    </p>
                                )}
                                <p className='mt-1'>
                                    <span className='font-medium text-[#3C3C3C]'>{t('requests.preferredDateTime')}</span>{' '}
                                    {formatDate(item.preferredDate)} | {item.preferredTime}
                                </p>
                                {item.reason && (
                                    <p className='text-xs text-gray-500'>
                                        <span className='font-medium text-gray-600'>{t('requests.reason')}</span> {item.reason}
                                    </p>
                                )}
                                {item.status === 'rejected' && item.rejectionReason && (
                                    <div className='mt-2 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700'>
                                        <span className='font-semibold'>{t('requests.rejectionReason')}</span> {item.rejectionReason}
                                    </div>
                                )}
                            </div>
                            <div className='text-xs text-gray-400 self-start sm:self-center'>
                                {t('requests.submitted')} {formatDate(item.createdAt)}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default MyAppointmentRequests
