import React, { useContext, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { AppContext } from '../context/AppContext'
import { toastApiError, translateApiMessage } from '../utils/apiError'
import { paymentLabel, openPaymentApp, readReceipt } from '../utils/paymentApps'

// Patient side: pick an app, copy the number, open the app, then tell the clinic "I paid".
const PaymentPanel = ({ item, onChanged }) => {
    const { backendUrl, token } = useContext(AppContext)
    const paymentMethods = item.payOptions || []
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    const [method, setMethod] = useState('')
    const [receipt, setReceipt] = useState('')
    const [receiptName, setReceiptName] = useState('')
    const [copied, setCopied] = useState(false)
    const [busy, setBusy] = useState(false)

    const claim = item.paymentClaim
    if (claim && claim.status === 'pending') {
        return <p className='sm:min-w-48 py-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded'>{t('payments.waiting')}</p>
    }
    if (!paymentMethods || paymentMethods.length === 0) {
        return <p className='sm:min-w-48 py-2 text-xs text-gray-500'>{t('myAppointments.paymentAtClinic')}</p>
    }

    const selected = paymentMethods.find((m) => m.key === method)
    const copy = async () => {
        try { await navigator.clipboard.writeText(selected.handle) } catch (e) { /* ignore */ }
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }
    const pickFile = async (e) => {
        const f = e.target.files[0]
        if (!f) return
        try {
            setReceipt(await readReceipt(f))
            setReceiptName(f.name)
        } catch (err) {
            setReceipt(''); setReceiptName('')
            toast.error(t('payments.badImage'))
        }
    }
    const submit = async () => {
        setBusy(true)
        try {
            const { data } = await axios.post(backendUrl + '/api/user/payment-claim', { appointmentId: item._id, method, receipt: receipt || undefined }, { headers: { token } })
            if (data.success) {
                toast.success(t('payments.sent'))
                setOpen(false)
                onChanged()
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            toastApiError(error)
        }
        setBusy(false)
    }

    if (!open) {
        return (
            <>
                {claim && claim.status === 'rejected' && <p className='sm:min-w-48 text-xs text-red-600'>{t('payments.rejected')}</p>}
                <button onClick={() => setOpen(true)} className='sm:min-w-48 py-2 rounded bg-primary text-white hover:opacity-90 transition-all'>{t('payments.pay')}</button>
            </>
        )
    }

    return (
        <div className='sm:min-w-64 text-start border rounded-lg p-3 bg-white flex flex-col gap-2'>
            <p className='text-xs text-gray-500'>{t('payments.amount')}</p>
            <p className='text-base font-semibold text-[#262626]'>{item.amount} {item.currency || ''}</p>
            <p className='text-xs text-gray-500 mt-1'>{t('payments.chooseApp')}</p>
            <div className='flex flex-wrap gap-1.5'>
                {paymentMethods.map((m) => (
                    <button key={m.key} onClick={() => setMethod(m.key)} className={`px-2.5 py-1 rounded-full border text-xs ${method === m.key ? 'bg-primary text-white border-primary' : 'text-gray-600 hover:bg-gray-50'}`}>{paymentLabel(m.key)}</button>
                ))}
            </div>
            {selected && (
                <>
                    <p className='text-xs text-gray-500 mt-1'>{t('payments.sendTo')}</p>
                    <div className='flex items-center gap-2'>
                        <span dir='ltr' className='flex-1 font-mono text-sm bg-gray-50 border rounded px-2 py-1 break-all'>{selected.handle}</span>
                        <button onClick={copy} className='text-xs px-2.5 py-1 border rounded hover:bg-gray-50'>{copied ? t('payments.copied') : t('payments.copy')}</button>
                    </div>
                    <button onClick={() => { if (openPaymentApp(method) === 'store') toast.info(t('payments.desktopNote')) }} className='py-1.5 rounded border border-primary text-primary text-sm hover:bg-primary hover:text-white transition-all'>{t('payments.openApp')}</button>
                    <label className='text-xs text-gray-500 mt-1'>{t('payments.receipt')}</label>
                    <input type='file' accept='image/png,image/jpeg,image/webp' onChange={pickFile} className='text-xs' />
                    {receiptName && <p className='text-xs text-gray-400 truncate'>{receiptName}</p>}
                    <button onClick={submit} disabled={busy} className='py-2 rounded bg-primary text-white text-sm disabled:opacity-50'>{busy ? t('payments.sending') : t('payments.iPaid')}</button>
                </>
            )}
            <button onClick={() => setOpen(false)} className='text-xs text-gray-400'>{t('payments.close')}</button>
        </div>
    )
}

export default PaymentPanel
