import { createContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import axios from 'axios'
import i18n from '../i18n'
import { toastApiError, translateApiMessage } from '../utils/apiError'
import { formatSlotDate as formatSlotDateUtil } from '../utils/formatDate'

export const AppContext = createContext()

const AppContextProvider = (props) => {

    // Clinic-wide currency, editable by the admin (stored in backend settings)
    const [currency, setCurrency] = useState(import.meta.env.VITE_CURRENCY || 'EGP')
    const [paymentMethods, setPaymentMethods] = useState([])
    const currencySymbol = currency + ' '
    const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

    // Month names come from the active i18n language; components re-render on language change
    const monthKeys = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const months = monthKeys.map((m) => i18n.t('months.' + m))

    // Formats both stored slot date formats (d_m_y and ISO yyyy-mm-dd)
    const slotDateFormat = (slotDate) => formatSlotDateUtil(slotDate, months)

    // Function to calculate the age eg. ( 20_01_2000 => 24 )
    const calculateAge = (dob) => {
        if (!dob) return ''
        const today = new Date()
        const birthDate = new Date(dob)
        let age = today.getFullYear() - birthDate.getFullYear()
        return age
    }

    const [doctors, setDoctors] = useState([])
    const [token, setToken] = useState(localStorage.getItem('token') ? localStorage.getItem('token') : '')
    const [userData, setUserData] = useState(false)

    // Getting Doctors using API
    const getDoctosData = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/doctor/list')
            if (data.success) {
                setDoctors(data.doctors)
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        }
    }

    // Getting User Profile using API
    const loadUserProfileData = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/user/get-profile', { headers: { token } })

            if (data.success) {
                setUserData(data.userData)
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        }
    }

    const getSettings = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/settings/public')
            if (data.success && data.settings && data.settings.currency) setCurrency(data.settings.currency)
            if (data.success && data.settings) setPaymentMethods(data.settings.paymentMethods || [])
        } catch (error) { /* keep the default currency */ }
    }

    useEffect(() => {
        getDoctosData()
        getSettings()
    }, [])

    useEffect(() => {
        if (token) {
            loadUserProfileData()
        }
    }, [token])

    const value = {
        doctors, getDoctosData, getSettings,
        currencySymbol,
        currency, paymentMethods,
        backendUrl,
        token, setToken,
        userData, setUserData, loadUserProfileData,
        slotDateFormat,
        calculateAge
    }

    return (
        <AppContext.Provider value={value}>
            {props.children}
        </AppContext.Provider>
    )

}

export default AppContextProvider
