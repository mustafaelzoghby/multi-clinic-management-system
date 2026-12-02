import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const BookAppointmentRequest = () => {
    const { backendUrl, token } = useContext(AppContext)
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [branches, setBranches] = useState([])
    const [branchId, setBranchId] = useState('')
    const [preferredDate, setPreferredDate] = useState('')
    const [preferredTime, setPreferredTime] = useState('')
    const [reason, setReason] = useState('')
    const [doctors, setDoctors] = useState([])
    const [doctorId, setDoctorId] = useState('')
    const [loading, setLoading] = useState(false)

    // Fetch active branches for dropdown
    const fetchBranches = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/branch/list')
            if (data.success) {
                setBranches(data.branches || [])
                if (data.branches && data.branches.length > 0) {
                    setBranchId(data.branches[0]._id)
                }
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        }
    }

    const fetchDoctors = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/doctor/list')
            if (data.success) setDoctors(data.doctors || [])
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(() => {
        fetchDoctors()
        fetchBranches()
    }, [backendUrl])

    const handleSubmit = async (e) => {
        e.preventDefault()

        const authToken = localStorage.getItem('token') || token
        if (!authToken) {
            toast.error(t('book.loginToRequest'))
            return navigate('/login')
        }

        if (!branchId || !preferredDate || !preferredTime) {
            return toast.error(t('book.fillRequired'))
        }
        if (doctors.length > 1 && !doctorId) {
            return toast.error(t('book.chooseDoctor'))
        }

        try {
            setLoading(true)
            const headers = {
                token: authToken,
                Authorization: `Bearer ${authToken}`
            }

            const { data } = await axios.post(
                backendUrl + '/api/appointment-request/create',
                { branchId, preferredDate, preferredTime, reason, ...(doctorId ? { doctorId } : {}) },
                { headers }
            )

            if (data.success) {
                toast.success(data.message || t('book.submitted'))
                navigate('/my-appointment-requests')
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

    return (
        <div className='flex flex-col gap-4 max-w-xl mx-auto my-10 p-6 border rounded-lg shadow-sm bg-white'>
            <h2 className='text-2xl font-semibold text-gray-800 border-b pb-3'>{t('book.heading')}</h2>
            <p className='text-sm text-gray-500'>{t('book.subheading')}</p>

            <form onSubmit={handleSubmit} className='flex flex-col gap-4 mt-2'>
                {doctors.length > 1 && (
                    <div className='flex flex-col gap-1'>
                        <label className='text-sm font-medium text-gray-700'>{t('book.doctor')} <span className='text-red-500'>*</span></label>
                        <select
                            value={doctorId}
                            onChange={(e) => setDoctorId(e.target.value)}
                            className='border rounded-md px-3 py-2 text-sm'
                        >
                            <option value=''>{t('book.selectDoctor')}</option>
                            {doctors.map((d) => (
                                <option key={d._id} value={d._id}>{d.name} ({d.speciality})</option>
                            ))}
                        </select>
                    </div>
                )}

                {/* Branch Selection */}
                <div className='flex flex-col gap-1'>
                    <label className='text-sm font-medium text-gray-700'>{t('book.branch')} <span className='text-red-500'>*</span></label>
                    <select
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        required
                        className='border border-zinc-300 rounded px-3 py-2 text-sm focus:outline-primary'
                    >
                        <option value='' disabled>{t('book.selectBranch')}</option>
                        {branches.map((branch) => (
                            <option key={branch._id} value={branch._id}>
                                {branch.name} ({branch.code})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Preferred Date */}
                <div className='flex flex-col gap-1'>
                    <label className='text-sm font-medium text-gray-700'>{t('book.preferredDate')} <span className='text-red-500'>*</span></label>
                    <input
                        type='date'
                        value={preferredDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        required
                        className='border border-zinc-300 rounded px-3 py-2 text-sm focus:outline-primary'
                    />
                </div>

                {/* Preferred Time */}
                <div className='flex flex-col gap-1'>
                    <label className='text-sm font-medium text-gray-700'>{t('book.preferredTime')} <span className='text-red-500'>*</span></label>
                    <input
                        type='text'
                        placeholder={t('book.timePlaceholder')}
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        required
                        className='border border-zinc-300 rounded px-3 py-2 text-sm focus:outline-primary'
                    />
                </div>

                {/* Reason / Notes */}
                <div className='flex flex-col gap-1'>
                    <label className='text-sm font-medium text-gray-700'>{t('book.reason')} <span className='text-gray-400 font-normal'>{t('book.optional')}</span></label>
                    <textarea
                        rows={3}
                        placeholder={t('book.reasonPlaceholder')}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className='border border-zinc-300 rounded px-3 py-2 text-sm focus:outline-primary resize-none'
                    />
                </div>

                {/* Submit Button */}
                <button
                    type='submit'
                    disabled={loading}
                    className='bg-primary text-white text-sm font-medium px-8 py-3 rounded-full hover:bg-primary/90 transition-all cursor-pointer mt-4 disabled:opacity-50'
                >
                    {loading ? t('book.submitting') : t('book.submit')}
                </button>
            </form>
        </div>
    )
}

export default BookAppointmentRequest
