import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DoctorContext } from '../../context/DoctorContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { FiArrowRight, FiRefreshCw, FiUser, FiPhone, FiMapPin, FiCalendar, FiAlertCircle, FiCheckCircle } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../../utils/apiError'

const DoctorOpenVisits = () => {
    const { dToken, backendUrl } = useContext(DoctorContext)
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()

    const [visits, setVisits] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchOpenVisits = async () => {
        const token = dToken || localStorage.getItem('dToken')
        if (!token) return

        try {
            setLoading(true)
            const headers = {
                dToken: token,
                Authorization: `Bearer ${token}`
            }

            const { data } = await axios.get(backendUrl + '/api/visit/doctor/open', { headers })

            if (data.success) {
                setVisits(data.visits || [])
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
        if (dToken) {
            fetchOpenVisits()
        }
    }, [dToken])

    const formatDate = (dateStr) => {
        if (!dateStr) return t('common.na')
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    return (
        <div className='p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl'>
            {/* Header */}
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                <div>
                    <h1 className='text-2xl font-bold text-gray-800'>{t('openVisits.heading')}</h1>
                    <p className='text-xs text-gray-500 mt-0.5'>{t('openVisits.subheading')}</p>
                </div>
                <div className='flex items-center gap-3'>
                    <span className='px-3 py-1 bg-blue-50 text-primary border border-blue-200 rounded-full text-xs font-semibold'>
                        {t('openVisits.waiting', { count: visits.length })}
                    </span>
                    <button
                        onClick={fetchOpenVisits}
                        disabled={loading}
                        className='text-xs px-3.5 py-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-white hover:text-gray-900 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs'
                    >
                        <FiRefreshCw className={`text-xs ${loading ? 'animate-spin' : ''}`} />
                        <span>{t('openVisits.refresh')}</span>
                    </button>
                </div>
            </div>

            {loading ? (
                <div className='py-16 text-center text-gray-400 text-sm'>
                    {t('openVisits.loading')}
                </div>
            ) : visits.length === 0 ? (
                <div className='bg-white border border-gray-200 rounded-xl p-12 text-center space-y-3 shadow-sm'>
                    <div className='w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl border border-emerald-100'>
                        <FiCheckCircle />
                    </div>
                    <p className='text-base font-semibold text-gray-800'>{t('openVisits.none')}</p>
                    <p className='text-xs text-gray-400 max-w-sm mx-auto'>
                        {t('openVisits.noneHint')}
                    </p>
                </div>
            ) : (
                <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
                    {visits.map((visit) => (
                        <div
                            key={visit._id}
                            className='bg-white border border-[#C9D8FF] rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-5'
                        >
                            <div className='space-y-4'>
                                {/* Top Row: Visit No & Date */}
                                <div className='flex items-center justify-between border-b pb-3'>
                                    <span className='text-xs font-bold text-primary px-3 py-0.5 bg-blue-50 border border-blue-200 rounded-full'>
                                        {visit.visitNo || t('openVisits.visitFallback')}
                                    </span>
                                    <span className='text-xs text-gray-500 flex items-center gap-1.5'>
                                        <FiCalendar className='text-gray-400' />
                                        {formatDate(visit.visitDate)}
                                    </span>
                                </div>

                                {/* Patient Demographics */}
                                <div>
                                    <p className='text-lg font-bold text-gray-800'>
                                        {visit.patientId?.name || t('openVisits.unknownPatient')}
                                    </p>
                                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 mt-2.5'>
                                        {visit.patientId?.patientId && (
                                            <p className='flex items-center gap-1.5'>
                                                <FiUser className='text-gray-400 shrink-0' />
                                                <span>{t('openVisits.id')} <strong className='text-gray-700'>{visit.patientId.patientId}</strong></span>
                                            </p>
                                        )}
                                        {visit.patientId?.phone && (
                                            <p className='flex items-center gap-1.5'>
                                                <FiPhone className='text-gray-400 shrink-0' />
                                                <span>{visit.patientId.phone}</span>
                                            </p>
                                        )}
                                        <p className='flex items-center gap-1.5 sm:col-span-2'>
                                            <FiMapPin className='text-gray-400 shrink-0' />
                                            <span>{t('openVisits.branch')} <strong className='text-gray-700'>{visit.branchId?.name || t('requests.clinicBranch')}</strong></span>
                                        </p>
                                    </div>
                                </div>

                                {/* Chief Complaint */}
                                {visit.chiefComplaint && (
                                    <div className='p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2'>
                                        <FiAlertCircle className='text-amber-600 shrink-0 mt-0.5' />
                                        <div>
                                            <p className='font-semibold'>{t('openVisits.chiefComplaint')}</p>
                                            <p className='mt-0.5 text-amber-800'>{visit.chiefComplaint}</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* CTA Action */}
                            <button
                                onClick={() => navigate(`/doctor-visit/${visit._id}`)}
                                className='w-full bg-primary text-white py-2.5 rounded-lg text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm'
                            >
                                <span>{t('openVisits.openVisit')}</span>
                                <FiArrowRight className='text-sm' />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default DoctorOpenVisits
