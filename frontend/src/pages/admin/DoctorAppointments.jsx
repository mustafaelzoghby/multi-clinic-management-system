import React, { useContext, useEffect } from 'react'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'
import { FiCheck, FiX, FiCalendar } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'

const DoctorAppointments = () => {
    const { dToken, appointments, getAppointments, cancelAppointment, completeAppointment } = useContext(DoctorContext)
    const { t } = useTranslation()
    const { slotDateFormat, calculateAge } = useContext(AppContext)

    useEffect(() => {
        if (dToken) {
            getAppointments()
        }
    }, [dToken])

    return (
        <div className='p-4 sm:p-6 lg:p-8 space-y-5 max-w-7xl'>
            {/* Header */}
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
                <div>
                    <h1 className='text-2xl font-bold text-gray-800'>{t('docAppts.heading')}</h1>
                    <p className='text-xs text-gray-500 mt-0.5'>{t('docAppts.subheading')}</p>
                </div>
                <div className='flex items-center gap-2'>
                    <span className='px-3 py-1 bg-blue-50 text-primary border border-blue-200 rounded-full text-xs font-semibold'>
                        {t('docAppts.total', { count: appointments.length })}
                    </span>
                </div>
            </div>

            {/* Appointments Table */}
            <div className='bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden'>
                <div className='hidden sm:grid grid-cols-[0.5fr_2.5fr_1.2fr_1fr_2.5fr_1fr_1.2fr] gap-3 py-3.5 px-6 border-b border-gray-200 bg-gray-50/80 text-xs font-semibold text-gray-600 uppercase tracking-wider'>
                    <p>#</p>
                    <p>{t('docAppts.patient')}</p>
                    <p>{t('docAppts.payment')}</p>
                    <p>{t('docAppts.age')}</p>
                    <p>{t('docAppts.dateTime')}</p>
                    <p>{t('docAppts.fees')}</p>
                    <p className='text-right'>{t('docAppts.action')}</p>
                </div>

                {appointments.length === 0 ? (
                    <div className='p-12 text-center text-gray-400 space-y-2'>
                        <FiCalendar className='mx-auto text-3xl text-gray-300' />
                        <p className='text-sm font-medium text-gray-600'>{t('docAppts.none')}</p>
                        <p className='text-xs'>{t('docAppts.noneHint')}</p>
                    </div>
                ) : (
                    <div className='divide-y divide-gray-100 max-h-[75vh] overflow-y-auto'>
                        {appointments.map((item, index) => (
                            <div
                                key={index}
                                className='flex flex-col sm:grid sm:grid-cols-[0.5fr_2.5fr_1.2fr_1fr_2.5fr_1fr_1.2fr] gap-3 items-start sm:items-center py-4 px-6 hover:bg-blue-50/30 transition-colors text-sm text-gray-700'
                            >
                                <p className='hidden sm:block text-xs font-semibold text-gray-400'>{index + 1}</p>

                                {/* Patient Info */}
                                <div className='flex items-center gap-3'>
                                    <img
                                        src={item.userData.image}
                                        className='w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0'
                                        alt={item.userData.name}
                                    />
                                    <div>
                                        <p className='font-semibold text-gray-900'>{item.userData.name}</p>
                                        <p className='sm:hidden text-xs text-gray-400 mt-0.5'>
                                            {t('docAppts.agePrefix', { age: calculateAge(item.userData.dob) })}
                                        </p>
                                    </div>
                                </div>

                                {/* Payment Mode */}
                                <div>
                                    <span
                                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                            item.payment
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}
                                    >
                                        {item.payment ? t('docAppts.online') : t('docAppts.cash')}
                                    </span>
                                </div>

                                {/* Age */}
                                <p className='hidden sm:block text-xs text-gray-600'>
                                    {t('docAppts.yrs', { age: calculateAge(item.userData.dob) })}
                                </p>

                                {/* Date & Time */}
                                <div className='text-xs text-gray-600'>
                                    <p className='font-medium text-gray-800'>{slotDateFormat(item.slotDate)}</p>
                                    <p className='text-gray-500 mt-0.5'>{item.slotTime}</p>
                                </div>

                                {/* Fees - currency frozen on the record at booking time; old records fall back to EGP */}
                                <p className='text-xs font-semibold text-gray-800'>
                                    {item.currency || 'EGP'}{item.amount}
                                </p>

                                {/* Action */}
                                <div className='w-full sm:w-auto flex sm:justify-end items-center mt-2 sm:mt-0'>
                                    {item.cancelled ? (
                                        <span className='px-2.5 py-1 text-xs font-semibold rounded-full bg-red-50 text-red-700 border border-red-200'>
                                            {t('status.cancelled')}
                                        </span>
                                    ) : item.isCompleted ? (
                                        <span className='px-2.5 py-1 text-xs font-semibold rounded-full bg-green-50 text-green-700 border border-green-200'>
                                            {t('status.completed')}
                                        </span>
                                    ) : (
                                        <div className='flex items-center gap-2'>
                                            <button
                                                onClick={() => cancelAppointment(item._id)}
                                                title={t('docAppts.cancelTitle')}
                                                className='w-8 h-8 rounded-lg flex items-center justify-center border border-red-200 text-red-600 bg-red-50/50 hover:bg-red-100 transition-all cursor-pointer'
                                            >
                                                <FiX className='text-sm' />
                                            </button>
                                            <button
                                                onClick={() => completeAppointment(item._id)}
                                                title={t('docAppts.completeTitle')}
                                                className='w-8 h-8 rounded-lg flex items-center justify-center border border-green-200 text-green-600 bg-green-50/50 hover:bg-green-100 transition-all cursor-pointer'
                                            >
                                                <FiCheck className='text-sm' />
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

export default DoctorAppointments
