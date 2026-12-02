import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import ReceptionistNavbar from '../../components/staff/ReceptionistNavbar'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../../utils/apiError'

const StaffDashboard = () => {
    const navigate = useNavigate()
    const { t, i18n } = useTranslation()
    const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

    const staffToken = localStorage.getItem('staffToken')
    const staffName = localStorage.getItem('staffName') || t('staff.staffFallback')
    const staffRole = localStorage.getItem('staffRole') || t('staff.receptionistFallback')

    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    // Track which card has the reject input open, and the typed reason
    const [rejectingId, setRejectingId] = useState(null)
    const [rejectionReason, setRejectionReason] = useState('')
    // Track which cards are mid-submission to disable their buttons
    const [submitting, setSubmitting] = useState({})

    const handleLogout = () => {
        localStorage.removeItem('staffToken')
        localStorage.removeItem('staffRole')
        localStorage.removeItem('staffName')
        navigate('/staff/login')
    }

    const fetchPendingRequests = async () => {
        try {
            setLoading(true)
            const { data } = await axios.get(backendUrl + '/api/appointment-request/pending', {
                headers: { Authorization: `Bearer ${staffToken}` }
            })

            if (data.success) {
                setRequests(data.requests || [])
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            if (error.response?.status === 401 || error.response?.status === 403) {
                toast.error(t('staffDash.sessionExpired'))
                handleLogout()
            } else {
                toastApiError(error)
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!staffToken) {
            navigate('/staff/login')
            return
        }
        fetchPendingRequests()
    }, [])

    const formatDate = (dateStr) => {
        if (!dateStr) return t('common.na')
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    const handleApprove = async (id) => {
        try {
            setSubmitting(prev => ({ ...prev, [id]: true }))
            const { data } = await axios.patch(
                backendUrl + `/api/appointment-request/${id}/review`,
                { status: 'approved' },
                { headers: { Authorization: `Bearer ${staffToken}` } }
            )

            if (data.success) {
                toast.success(t('staffDash.approved'))
                setRequests(prev => prev.filter(r => r._id !== id))
            } else {
                toast.error(data.message ? translateApiMessage(data.message) : t('staffDash.approveFailed'))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error, 'staffDash.approveFailed2')
        } finally {
            setSubmitting(prev => ({ ...prev, [id]: false }))
        }
    }

    const handleRejectOpen = (id) => {
        setRejectingId(id)
        setRejectionReason('')
    }

    const handleRejectCancel = () => {
        setRejectingId(null)
        setRejectionReason('')
    }

    const handleRejectSubmit = async (id) => {
        if (!rejectionReason.trim()) {
            toast.error(t('staffDash.enterReason'))
            return
        }

        try {
            setSubmitting(prev => ({ ...prev, [id]: true }))
            const { data } = await axios.patch(
                backendUrl + `/api/appointment-request/${id}/review`,
                { status: 'rejected', rejectionReason: rejectionReason.trim() },
                { headers: { Authorization: `Bearer ${staffToken}` } }
            )

            if (data.success) {
                toast.success(t('staffDash.rejected'))
                setRequests(prev => prev.filter(r => r._id !== id))
                setRejectingId(null)
                setRejectionReason('')
            } else {
                toast.error(data.message ? translateApiMessage(data.message) : t('staffDash.rejectFailed'))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error, 'staffDash.rejectFailed2')
        } finally {
            setSubmitting(prev => ({ ...prev, [id]: false }))
        }
    }

    return (
        <div className='min-h-screen bg-gray-50'>
            {/* Receptionist Navbar */}
            <ReceptionistNavbar />

            {/* Main content */}
            <div className='max-w-5xl mx-auto px-4 py-8'>
                <div className='flex items-center justify-between mb-5'>
                    <div>
                        <p className='text-xl font-semibold text-gray-800'>{t('staffDash.heading')}</p>
                        <p className='text-xs text-gray-500 mt-0.5'>{t('staffDash.subheading')}</p>
                    </div>
                    <button
                        onClick={fetchPendingRequests}
                        className='text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-white transition-all cursor-pointer'
                    >
                        {t('openVisits.refresh')}
                    </button>
                </div>

                {loading ? (
                    <p className='py-12 text-center text-gray-500 text-sm'>{t('staffDash.loading')}</p>
                ) : requests.length === 0 ? (
                    <div className='bg-white border rounded-xl p-10 text-center'>
                        <p className='text-gray-700 font-medium'>{t('staffDash.none')}</p>
                        <p className='text-xs text-gray-400 mt-1'>{t('staffDash.noneHint')}</p>
                    </div>
                ) : (
                    <div className='space-y-4'>
                        {requests.map((req) => (
                            <div key={req._id} className='bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow'>
                                <div className='flex flex-col sm:flex-row sm:items-start justify-between gap-3'>
                                    {/* Patient info */}
                                    <div className='space-y-1'>
                                        <div className='flex items-center gap-2'>
                                            <p className='font-semibold text-gray-900 text-base'>
                                                {req.patientId?.name || t('openVisits.unknownPatient')}
                                            </p>
                                            <span className='text-xs px-2 py-0.5 bg-yellow-100 text-yellow-800 border border-yellow-300 rounded-full font-medium'>
                                                {t('status.pending')}
                                            </span>
                                        </div>

                                        <div className='text-xs text-gray-500 space-y-0.5'>
                                            {req.patientId?.patientId && (
                                                <p><span className='font-medium text-gray-600'>{t('staffDash.patientId')}</span> {req.patientId.patientId}</p>
                                            )}
                                            {req.patientId?.phone && (
                                                <p><span className='font-medium text-gray-600'>{t('staffDash.phone')}</span> {req.patientId.phone}</p>
                                            )}
                                            {req.patientId?.email && (
                                                <p><span className='font-medium text-gray-600'>{t('staffDash.email')}</span> {req.patientId.email}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Appointment details */}
                                    <div className='text-xs text-gray-600 space-y-0.5 sm:text-right'>
                                        <p className='font-medium text-gray-700 text-sm'>
                                            {req.branchId?.name || t('requests.clinicBranch')}
                                        </p>
                                        <p>
                                            <span className='font-medium'>{t('staffDash.preferredDate')}</span> {formatDate(req.preferredDate)}
                                        </p>
                                        <p>
                                            <span className='font-medium'>{t('staffDash.preferredTime')}</span> {req.preferredTime}
                                        </p>
                                        <p className='text-gray-400'>
                                            {t('requests.submitted')} {formatDate(req.createdAt)}
                                        </p>
                                    </div>
                                </div>

                                {req.reason && (
                                    <div className='mt-3 pt-3 border-t text-xs text-gray-600'>
                                        <span className='font-medium text-gray-700'>{t('staffDash.reason')} </span>{req.reason}
                                    </div>
                                )}

                                {/* Action area */}
                                <div className='mt-4 pt-4 border-t'>
                                    {rejectingId === req._id ? (
                                        /* Inline reject form */
                                        <div className='space-y-2'>
                                            <input
                                                type='text'
                                                value={rejectionReason}
                                                onChange={(e) => setRejectionReason(e.target.value)}
                                                placeholder={t('staffDash.reasonPh')}
                                                className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-400'
                                                autoFocus
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleRejectSubmit(req._id)
                                                    if (e.key === 'Escape') handleRejectCancel()
                                                }}
                                            />
                                            <div className='flex gap-2'>
                                                <button
                                                    onClick={() => handleRejectSubmit(req._id)}
                                                    disabled={submitting[req._id]}
                                                    className='text-xs px-4 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all disabled:opacity-60 cursor-pointer'
                                                >
                                                    {submitting[req._id] ? t('staffDash.rejecting') : t('staffDash.confirmReject')}
                                                </button>
                                                <button
                                                    onClick={handleRejectCancel}
                                                    disabled={submitting[req._id]}
                                                    className='text-xs px-4 py-1.5 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-60 cursor-pointer'
                                                >
                                                    {t('common.cancel')}
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        /* Approve / Reject buttons */
                                        <div className='flex gap-2'>
                                            <button
                                                onClick={() => handleApprove(req._id)}
                                                disabled={submitting[req._id]}
                                                className='text-xs px-5 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all disabled:opacity-60 cursor-pointer font-medium'
                                            >
                                                {submitting[req._id] ? t('staffDash.processing') : t('staffDash.approve')}
                                            </button>
                                            <button
                                                onClick={() => handleRejectOpen(req._id)}
                                                disabled={submitting[req._id]}
                                                className='text-xs px-5 py-1.5 border border-red-400 text-red-600 rounded-lg hover:bg-red-50 transition-all disabled:opacity-60 cursor-pointer font-medium'
                                            >
                                                {t('staffDash.reject')}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default StaffDashboard
