import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { dbLabel } from '../i18n/helpers'
import PaymentPanel from '../components/PaymentPanel'
import { toastApiError, translateApiMessage } from '../utils/apiError'
import { formatSlotDate as formatSlotDateUtil } from '../utils/formatDate'

const MyAppointments = () => {

    const { backendUrl, token } = useContext(AppContext)
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [appointments, setAppointments] = useState([])

    const months = [t('months.Jan'), t('months.Feb'), t('months.Mar'), t('months.Apr'), t('months.May'), t('months.Jun'), t('months.Jul'), t('months.Aug'), t('months.Sep'), t('months.Oct'), t('months.Nov'), t('months.Dec')];

    const slotDateFormat = (slotDate) => formatSlotDateUtil(slotDate, months)

    // Getting User Appointments Data Using API
    const getUserAppointments = async () => {
        try {

            const { data } = await axios.get(backendUrl + '/api/user/appointments', { headers: { token } })
            setAppointments(data.appointments.reverse())

        } catch (error) {
            console.log(error)
            toastApiError(error)
        }
    }

    // Function to cancel appointment Using API
    const cancelAppointment = async (appointmentId) => {

        try {

            const { data } = await axios.post(backendUrl + '/api/user/cancel-appointment', { appointmentId }, { headers: { token } })

            if (data.success) {
                toast.success(data.message)
                getUserAppointments()
            } else {
                toast.error(translateApiMessage(data.message))
            }   

        } catch (error) {
            console.log(error)
            toastApiError(error)
        }

    }

    useEffect(() => {
        if (token) {
            getUserAppointments()
        }
    }, [token])

    return (
        <div>
            <p className='pb-3 mt-12 text-lg font-medium text-gray-600 border-b'>{t('myAppointments.heading')}</p>
            <div className=''>
                {appointments.map((item, index) => (
                    <div key={index} className='grid grid-cols-[1fr_2fr] gap-4 sm:flex sm:gap-6 py-4 border-b'>
                        <div>
                            <img className='w-36 bg-[#EAEFFF]' src={item.docData.image} alt="" />
                        </div>
                        <div className='flex-1 text-sm text-[#5E5E5E]'>
                            <p className='text-[#262626] text-base font-semibold'>{item.docData.name}</p>
                            <p>{dbLabel(t, item.docData.speciality)}</p>
                            <p className='text-[#464646] font-medium mt-1'>{t('myAppointments.address')}</p>
                            <p className=''>{item.docData.address.line1}</p>
                            <p className=''>{item.docData.address.line2}</p>
                            <p className=' mt-1'><span className='text-sm text-[#3C3C3C] font-medium'>{t('myAppointments.dateTime')}</span> {slotDateFormat(item.slotDate)} |  {item.slotTime}</p>
                        </div>
                        <div></div>
                        <div className='flex flex-col gap-2 justify-end text-sm text-center'>
                            {!item.cancelled && !item.isCompleted && !item.payment && <PaymentPanel item={item} onChanged={getUserAppointments} />}
                            {!item.cancelled && !item.isCompleted && item.payment && <p className='sm:min-w-48 py-2 text-xs text-gray-500'>{t('myAppointments.paymentAtClinic')}</p>}
                            {item.payment && !item.isCompleted && <button className='sm:min-w-48 py-2 border rounded text-[#696969] bg-[#EAEFFF]'>{t('myAppointments.paid')}</button>}

                            {item.isCompleted && <button className='sm:min-w-48 py-2 border border-green-500 rounded text-green-500'>{t('myAppointments.completed')}</button>}

                            {!item.cancelled && !item.isCompleted && <button onClick={() => cancelAppointment(item._id)} className='text-[#696969] sm:min-w-48 py-2 border rounded hover:bg-red-600 hover:text-white transition-all duration-300'>{t('myAppointments.cancel')}</button>}
                            {item.cancelled && !item.isCompleted && <button className='sm:min-w-48 py-2 border border-red-500 rounded text-red-500'>{t('myAppointments.cancelled')}</button>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default MyAppointments
