import React from 'react'
import { useTranslation } from 'react-i18next'
import { PAYMENT_KEYS, paymentLabel } from '../utils/paymentApps'

// One number/handle field per payment app. value: { key: handle }
export const toHandleMap = (list) => {
    const h = {}
    ;(list || []).forEach((m) => { h[m.key] = m.handle })
    return h
}
export const fromHandleMap = (map) => PAYMENT_KEYS.map((key) => ({ key, handle: ((map || {})[key] || '').trim() }))

const PaymentHandlesEditor = ({ value, onChange, disabled }) => {
    const { t } = useTranslation()
    return (
        <div className='flex flex-col gap-3'>
            {PAYMENT_KEYS.map((key) => (
                <div key={key} className='flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3'>
                    <label className='text-sm text-gray-700 sm:w-48 shrink-0'>{paymentLabel(key)}</label>
                    <input
                        type='text'
                        dir='ltr'
                        disabled={disabled}
                        value={(value || {})[key] || ''}
                        onChange={(e) => onChange({ ...(value || {}), [key]: e.target.value })}
                        placeholder={t('payments.handle')}
                        maxLength={80}
                        className='border rounded-lg px-3 py-2 flex-1 text-sm focus:outline-none focus:border-primary disabled:bg-gray-50'
                    />
                </div>
            ))}
        </div>
    )
}

export default PaymentHandlesEditor
