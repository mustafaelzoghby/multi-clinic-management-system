import React, { useEffect, useContext } from 'react'
import { assets } from '../../assets/admin/assets'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { useTranslation } from 'react-i18next'

const AllAppointments = () => {

    const { aToken, appointments, cancelAppointment, getAllAppointments } = useContext(AdminContext)
    const { t } = useTranslation()
    const { slotDateFormat, calculateAge } = useContext(AppContext)

    useEffect(() => {
        if (aToken) {
            getAllAppointments()
        }
    }, [aToken])

    return (
        <div className='w-full max-w-6xl m-5 '>

            <p className='mb-3 text-lg font-medium'>{t('allAppts.heading')}</p>

            <div className='bg-white border rounded text-sm max-h-[80vh] overflow-y-scroll'>
                <div className='hidden sm:grid grid-cols-[0.5fr_3fr_1fr_3fr_3fr_1fr_1fr] grid-flow-col py-3 px-6 border-b'>
                    <p>#</p>
                    <p>{t('allAppts.patient')}</p>
                    <p>{t('allAppts.age')}</p>
                    <p>{t('allAppts.dateTime')}</p>
                    <p>{t('allAppts.doctor')}</p>
                    <p>{t('allAppts.fees')}</p>
                    <p>{t('allAppts.action')}</p>
                </div>
                {appointments.map((item, index) => (
                    <div className='flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[0.5fr_3fr_1fr_3fr_3fr_1fr_1fr] items-center text-gray-500 py-3 px-6 border-b hover:bg-gray-50' key={index}>
                        <p className='max-sm:hidden'>{index + 1}</p>
                        <div className='flex items-center gap-2'>
                            <img src={item.userData.image} className='w-8 rounded-full' alt="" /> <p>{item.userData.name}</p>
                        </div>
                        <p className='max-sm:hidden'>{calculateAge(item.userData.dob)}</p>
                        <p>{slotDateFormat(item.slotDate)}, {item.slotTime}</p>
                        <div className='flex items-center gap-2'>
                            <img src={item.docData.image} className='w-8 rounded-full bg-gray-200' alt="" /> <p>{item.docData.name}</p>
                        </div>
                        {/* currency frozen on the record at booking time; records from before this field fall back to EGP */}
                        <p>{item.currency || 'EGP'}{item.amount}</p>
                        {item.cancelled ? <p className='text-red-400 text-xs font-medium'>{t('status.cancelled')}</p> : item.isCompleted ? <p className='text-green-500 text-xs font-medium'>{t('status.completed')}</p> : <img onClick={() => cancelAppointment(item._id)} className='w-10 cursor-pointer' src={assets.cancel_icon} alt="" />}
                    </div>
                ))}
            </div>

        </div>
    )
}

export default AllAppointments
