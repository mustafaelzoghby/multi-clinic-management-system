import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { AppContext } from '../../context/AppContext'
import { AdminContext } from '../../context/AdminContext'
import PaymentHandlesEditor, { toHandleMap, fromHandleMap } from '../../components/PaymentHandlesEditor'

// Clinic-wide settings (admin only): currency shown next to every fee.
const Settings = () => {
    const { backendUrl, currency, getSettings, paymentMethods } = useContext(AppContext)
    const { aToken } = useContext(AdminContext)
    const { t } = useTranslation()
    const [value, setValue] = useState(currency)
    const [saving, setSaving] = useState(false)

    useEffect(() => { setValue(currency) }, [currency])

    const [handles, setHandles] = useState({})
    const [savingPay, setSavingPay] = useState(false)
    useEffect(() => {
        setHandles(toHandleMap(paymentMethods))
    }, [paymentMethods])

    const [docs, setDocs] = useState([])
    const [docId, setDocId] = useState('')
    const [docHandles, setDocHandles] = useState({})
    const [savingDoc, setSavingDoc] = useState(false)
    const loadDocs = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/admin/all-doctors', { headers: { aToken } })
            if (data.success) setDocs(data.doctors)
        } catch (error) { /* list stays empty */ }
    }
    useEffect(() => { if (aToken) loadDocs() }, [aToken])
    const pickDoctor = (id) => {
        setDocId(id)
        const d = docs.find((x) => x._id === id)
        setDocHandles(toHandleMap(d && d.paymentMethods))
    }
    const saveDoctor = async () => {
        setSavingDoc(true)
        try {
            const { data } = await axios.put(backendUrl + '/api/admin/doctor-payment-methods', { docId, paymentMethods: fromHandleMap(docHandles) }, { headers: { aToken } })
            if (data.success) { toast.success(t('settings.saved')); loadDocs() } else toast.error(data.message || t('settings.failed'))
        } catch (error) { toast.error(t('settings.failed')) }
        setSavingDoc(false)
    }

    const savePayments = async () => {
        setSavingPay(true)
        try {
            const list = fromHandleMap(handles)
            const { data } = await axios.put(backendUrl + '/api/settings/payment-methods', { paymentMethods: list }, { headers: { aToken } })
            if (data.success) {
                toast.success(t('settings.saved'))
                getSettings()
            } else {
                toast.error(data.message || t('settings.failed'))
            }
        } catch (error) {
            toast.error(t('settings.failed'))
        }
        setSavingPay(false)
    }

    const save = async () => {
        setSaving(true)
        try {
            const { data } = await axios.put(backendUrl + '/api/settings', { currency: value }, { headers: { aToken } })
            if (data.success) {
                toast.success(t('settings.saved'))
                getSettings()
            } else {
                toast.error(data.message || t('settings.failed'))
            }
        } catch (error) {
            toast.error(t('settings.failed'))
        }
        setSaving(false)
    }

    return (
        <div className='w-full max-w-2xl'>
            <h1 className='text-xl font-semibold text-gray-800 mb-6'>{t('settings.title')}</h1>
            <div className='bg-white border rounded-xl p-6 flex flex-col gap-4'>
                <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>{t('settings.currencyLabel')}</label>
                    <input
                        type='text'
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder='EGP'
                        maxLength={12}
                        className='border rounded-lg px-3 py-2 w-40 focus:outline-none focus:border-primary'
                    />
                    <p className='text-xs text-gray-400 mt-2'>{t('settings.currencyHint', { currency: value || 'EGP' })}</p>
                </div>
                <button
                    onClick={save}
                    disabled={saving || !value.trim()}
                    className='bg-primary text-white px-8 py-2 rounded-full text-sm w-fit disabled:opacity-50'
                >
                    {saving ? t('settings.saving') : t('settings.save')}
                </button>
            </div>

            <div className='bg-white border rounded-xl p-6 flex flex-col gap-4 mt-6'>
                <div>
                    <p className='text-base font-semibold text-gray-800'>{t('payments.title')}</p>
                    <p className='text-xs text-gray-400 mt-1'>{t('payments.hint')}</p>
                </div>
                <PaymentHandlesEditor value={handles} onChange={setHandles} />
                <button
                    onClick={savePayments}
                    disabled={savingPay}
                    className='bg-primary text-white px-8 py-2 rounded-full text-sm w-fit disabled:opacity-50'
                >
                    {savingPay ? t('settings.saving') : t('settings.save')}
                </button>
            </div>

            <div className='bg-white border rounded-xl p-6 flex flex-col gap-4 mt-6'>
                <div>
                    <p className='text-base font-semibold text-gray-800'>{t('payments.doctorTitle')}</p>
                    <p className='text-xs text-gray-400 mt-1'>{t('payments.doctorHint')}</p>
                </div>
                <select value={docId} onChange={(e) => pickDoctor(e.target.value)} className='border rounded-lg px-3 py-2 text-sm w-full sm:w-72'>
                    <option value=''>{t('payments.chooseDoctor')}</option>
                    {docs.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
                {docId && (
                    <>
                        {Object.values(docHandles).every((v) => !(v || '').trim()) && <p className='text-xs text-amber-700'>{t('payments.usingDefault')}</p>}
                        <PaymentHandlesEditor value={docHandles} onChange={setDocHandles} />
                        <button onClick={saveDoctor} disabled={savingDoc} className='bg-primary text-white px-8 py-2 rounded-full text-sm w-fit disabled:opacity-50'>
                            {savingDoc ? t('settings.saving') : t('settings.save')}
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}

export default Settings
