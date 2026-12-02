import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import ReceptionistNavbar from '../../components/staff/ReceptionistNavbar'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../../utils/apiError'
import { formatSlotDate as formatSlotDateUtil } from '../../utils/formatDate'

const ConfirmedAppointments = () => {
    const navigate = useNavigate()
    const { t, i18n } = useTranslation()
    const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

    const staffToken = localStorage.getItem('staffToken')
    const staffName = localStorage.getItem('staffName') || t('staff.staffFallback')
    const staffRole = localStorage.getItem('staffRole') || t('staff.receptionistFallback')

    const [appointments, setAppointments] = useState([])
    const [loading, setLoading] = useState(true)
    const [checkingIn, setCheckingIn] = useState({})

    const handleLogout = () => {
        localStorage.removeItem('staffToken')
        localStorage.removeItem('staffRole')
        localStorage.removeItem('staffName')
        navigate('/staff/login')
    }

    const fetchConfirmedAppointments = async () => {
        try {
            setLoading(true)
            const { data } = await axios.get(
                backendUrl + '/api/appointment-request/appointments/confirmed',
                { headers: { Authorization: `Bearer ${staffToken}` } }
            )

            if (data.success) {
                setAppointments(data.appointments || [])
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
        fetchConfirmedAppointments()
    }, [])

    const handleCheckIn = async (appointmentId) => {
        try {
            setCheckingIn(prev => ({ ...prev, [appointmentId]: true }))
            const { data } = await axios.patch(
                backendUrl + `/api/appointment-request/${appointmentId}/check-in`,
                {},
                { headers: { Authorization: `Bearer ${staffToken}` } }
            )

            if (data.success) {
                toast.success(data.message || t('confirmed.checkedIn'))
                setAppointments(prev => prev.filter(a => a._id.toString() !== appointmentId.toString()))
            } else {
                toast.error(data.message ? translateApiMessage(data.message) : t('confirmed.failed'))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error, 'confirmed.failed2')
        } finally {
            setCheckingIn(prev => ({ ...prev, [appointmentId]: false }))
        }
    }

    const monthKeys = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const months = monthKeys.map((m) => t('months.' + m))
    const formatSlotDate = (slotDate) => {
        if (!slotDate) return t('common.na')
        return formatSlotDateUtil(slotDate, months)
    }

    return (
        <div className='min-h-screen bg-gray-50'>
            {/* Receptionist Navbar */}
            <ReceptionistNavbar />

            {/* Main content */}
            <div className='max-w-5xl mx-auto px-4 py-8'>
                <div className='flex items-center justify-between mb-5'>
                    <div>
                        <p className='text-xl font-semibold text-gray-800'>{t('confirmed.heading')}</p>
                        <p className='text-xs text-gray-500 mt-0.5'>{t('confirmed.subheading')}</p>
                    </div>
                    <button
                        onClick={fetchConfirmedAppointments}
                        className='text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-white transition-all cursor-pointer'
                    >
                        {t('openVisits.refresh')}
                    </button>
                </div>

                {loading ? (
                    <p className='py-12 text-center text-gray-500 text-sm'>{t('confirmed.loading')}</p>
                ) : appointments.length === 0 ? (
                    <div className='bg-white border rounded-xl p-10 text-center'>
                        <p className='text-gray-700 font-medium'>{t('confirmed.none')}</p>
                        <p className='text-xs text-gray-400 mt-1'>{t('confirmed.noneHint')}</p>
                    </div>
                ) : (
                    <div className='space-y-4'>
                        {appointments.map((appt) => (
                            <div key={appt._id} className='bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow'>
                                <div className='flex flex-col sm:flex-row sm:items-start justify-between gap-3'>
                                    {/* Patient info */}
                                    <div className='space-y-1'>
                                        <div className='flex items-center gap-2'>
                                            <p className='font-semibold text-gray-900 text-base'>
                                                {appt.patient?.name || t('openVisits.unknownPatient')}
                                            </p>
                                            <span className='text-xs px-2 py-0.5 bg-green-100 text-green-800 border border-green-300 rounded-full font-medium'>
                                                {t('confirmed.badge')}
                                            </span>
                                        </div>

                                        <div className='text-xs text-gray-500 space-y-0.5'>
                                            {appt.patient?.patientId && (
                                                <p><span className='font-medium text-gray-600'>{t('staffDash.patientId')}</span> {appt.patient.patientId}</p>
                                            )}
                                            {appt.patient?.phone && (
                                                <p><span className='font-medium text-gray-600'>{t('staffDash.phone')}</span> {appt.patient.phone}</p>
                                            )}
                                            {appt.doctor && (
                                                <p>
                                                    <span className='font-medium text-gray-600'>{t('confirmed.doctor')}</span>{' '}
                                                    {appt.doctor.name}
                                                    {appt.doctor.speciality ? ` — ${appt.doctor.speciality}` : ''}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Slot details */}
                                    <div className='text-xs text-gray-600 space-y-0.5 sm:text-right'>
                                        <p>
                                            <span className='font-medium'>{t('confirmed.date')}</span> {formatSlotDate(appt.slotDate)}
                                        </p>
                                        <p>
                                            <span className='font-medium'>{t('confirmed.time')}</span> {appt.slotTime}
                                        </p>
                                        {appt.payment && (
                                            <p className='text-green-600 font-medium'>{t('myAppointments.paid')}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Check In action */}
                                <div className='mt-4 pt-4 border-t flex items-center justify-between'>
                                    <p className='text-xs text-gray-400'>
                                        {t('confirmed.apptId')} {appt._id}
                                    </p>
                                    <button
                                        onClick={() => handleCheckIn(appt._id)}
                                        disabled={checkingIn[appt._id]}
                                        className='text-xs px-6 py-1.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-all disabled:opacity-60 cursor-pointer font-medium'
                                    >
                                        {checkingIn[appt._id] ? t('confirmed.checkingIn') : t('confirmed.checkIn')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default ConfirmedAppointments
