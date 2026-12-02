import axios from 'axios'
import React, { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DoctorContext } from '../../context/DoctorContext'
import { AdminContext } from '../../context/AdminContext'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../../utils/apiError'

const AdminLogin = () => {

    const [state, setState] = useState('Admin')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    const navigate = useNavigate()
    const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

    const { setDToken } = useContext(DoctorContext)
    const { t } = useTranslation()
    const { setAToken } = useContext(AdminContext)

    const onSubmitHandler = async (event) => {
        event.preventDefault();

        if (state === 'Admin') {
            const { data } = await axios.post(backendUrl + '/api/admin/login', { email, password })
            if (data.success) {
                setAToken(data.token)
                localStorage.setItem('aToken', data.token)
                toast.success(t('adminLogin.adminSuccess'))
                navigate('/admin-dashboard')
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } else {
            const { data } = await axios.post(backendUrl + '/api/doctor/login', { email, password })
            if (data.success) {
                setDToken(data.token)
                localStorage.setItem('dToken', data.token)
                toast.success(t('adminLogin.doctorSuccess'))
                navigate('/doctor-dashboard')
            } else {
                toast.error(translateApiMessage(data.message))
            }
        }
    }

    return (
        <form onSubmit={onSubmitHandler} className='min-h-[80vh] flex items-center justify-center py-10'>
            <div className='flex flex-col gap-3 m-auto items-start p-8 min-w-[340px] sm:min-w-96 border rounded-xl text-[#5E5E5E] text-sm shadow-lg bg-white'>
                <p className='text-2xl font-semibold m-auto'>{state === 'Admin' ? t('adminLogin.adminLogin') : t('adminLogin.doctorLogin')}</p>
                <div className='w-full '>
                    <p>{t('login.email')}</p>
                    <input onChange={(e) => setEmail(e.target.value)} value={email} className='border border-[#DADADA] rounded w-full p-2 mt-1' type="email" required />
                </div>
                <div className='w-full '>
                    <p>{t('login.password')}</p>
                    <input onChange={(e) => setPassword(e.target.value)} value={password} className='border border-[#DADADA] rounded w-full p-2 mt-1' type="password" required />
                </div>
                <button className='bg-primary text-white w-full py-2 rounded-md text-base cursor-pointer'>{t('adminLogin.loginBtn')}</button>
                {
                    state === 'Admin'
                        ? <p>{t('adminLogin.doctorLoginQ')} <span onClick={() => setState('Doctor')} className='text-primary underline cursor-pointer'>{t('login.clickHere')}</span></p>
                        : <p>{t('adminLogin.adminLoginQ')} <span onClick={() => setState('Admin')} className='text-primary underline cursor-pointer'>{t('login.clickHere')}</span></p>
                }
            </div>
        </form>
    )
}

export default AdminLogin
