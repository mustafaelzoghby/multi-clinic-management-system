import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import ReceptionistNavbar from '../../components/staff/ReceptionistNavbar'
import { toastApiError, translateApiMessage } from '../../utils/apiError'
import { formatSlotDate as formatSlotDateUtil } from '../../utils/formatDate'
import { paymentLabel } from '../../utils/paymentApps'

const StaffPayments = () => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const backendUrl = import.meta.env.VITE_BACKEND_URL || ''
    const staffToken = localStorage.getItem('staffToken')
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [busy, setBusy] = useState({})
    const [receipt, setReceipt] = useState('')

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => t('months.' + m))
    const headers = { Authorization: `Bearer ${staffToken}` }

    const load = async () => {
        try {
            setLoading(true)
            const { data } = await axios.get(backendUrl + '/api/appointment-request/payments/pending', { headers })
            if (data.success) setItems(data.appointments || [])
            else toast.error(translateApiMessage(data.message))
        } catch (error) {
            toastApiError(error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!staffToken) { navigate('/staff/login'); return }
        load()
    }, [])

    const review = async (id, status) => {
        setBusy((b) => ({ ...b, [id]: true }))
        try {
            const { data } = await axios.patch(backendUrl + `/api/appointment-request/payments/${id}/review`, { status }, { headers })
            if (data.success) {
                toast.success(t(status === 'confirmed' ? 'payments.confirmedToast' : 'payments.rejectedToast'))
                setItems((prev) => prev.filter((a) => a._id !== id))
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            toastApiError(error)
        }
        setBusy((b) => ({ ...b, [id]: false }))
    }

    return (
        <div className='min-h-screen bg-gray-50'>
            <ReceptionistNavbar />
            <div className='max-w-5xl mx-auto px-4 py-8'>
                <div className='flex items-center justify-between mb-5'>
                    <p className='text-xl font-semibold text-gray-800'>{t('payments.heading')}</p>
                    <button onClick={load} className='text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-white cursor-pointer'>{t('openVisits.refresh')}</button>
                </div>
                {loading ? (
                    <p className='py-12 text-center text-gray-500 text-sm'>{t('confirmed.loading')}</p>
                ) : items.length === 0 ? (
                    <div className='bg-white border rounded-xl p-10 text-center'><p className='text-gray-700 font-medium'>{t('payments.empty')}</p></div>
                ) : (
                    <div className='space-y-4'>
                        {items.map((a) => (
                            <div key={a._id} className='bg-white border rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                                <div className='text-sm text-gray-600 space-y-0.5'>
                                    <p className='text-base font-semibold text-gray-900'>{a.paymentClaim.amount} {a.paymentClaim.currency}</p>
                                    <p><span className='font-medium'>{t('payments.patient')}:</span> {a.userData?.name}</p>
                                    <p><span className='font-medium'>{t('payments.doctor')}:</span> {a.docData?.name} | {formatSlotDateUtil(a.slotDate, months)} {a.slotTime}</p>
                                    <p><span className='font-medium'>{t('payments.method')}:</span> {paymentLabel(a.paymentClaim.method)}</p>
                                    <p><span className='font-medium'>{t('payments.sentTo')}:</span> <span dir='ltr'>{a.paymentClaim.handle}</span></p>
                                    {a.paymentClaim.receipt ? (
                                        <button onClick={() => setReceipt(a.paymentClaim.receipt)} className='text-primary text-xs underline'>{t('payments.viewReceipt')}</button>
                                    ) : <p className='text-xs text-gray-400'>{t('payments.noReceipt')}</p>}
                                </div>
                                <div className='flex gap-2'>
                                    <button disabled={busy[a._id]} onClick={() => review(a._id, 'confirmed')} className='px-5 py-2 rounded-full bg-green-600 text-white text-sm disabled:opacity-50'>{t('payments.confirm')}</button>
                                    <button disabled={busy[a._id]} onClick={() => review(a._id, 'rejected')} className='px-5 py-2 rounded-full border border-red-500 text-red-500 text-sm disabled:opacity-50'>{t('payments.reject')}</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            {receipt && (
                <div onClick={() => setReceipt('')} className='fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4'>
                    <img src={receipt} alt='' className='max-h-full max-w-full rounded' />
                </div>
            )}
        </div>
    )
}

export default StaffPayments
