import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../../utils/apiError'

const AddReceptionist = () => {
    const { backendUrl } = useContext(AppContext)
    const { aToken } = useContext(AdminContext)

    const [loading, setLoading] = useState(false)
    const { t } = useTranslation()
    const [branches, setBranches] = useState([])
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [phone, setPhone] = useState('')
    const [branchId, setBranchId] = useState('')

    useEffect(() => {
        const load = async () => {
            try {
                const { data } = await axios.get(backendUrl + '/api/branch/list')
                if (data.success && data.branches) {
                    setBranches(data.branches)
                    if (data.branches.length > 0) setBranchId(data.branches[0]._id)
                }
            } catch (error) {
                toastApiError(error)
            }
        }
        load()
    }, [backendUrl])

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!name || !email || !password || !branchId) {
            toast.error(t('addRec.fillRequired'))
            return
        }
        try {
            setLoading(true)
            const { data } = await axios.post(
                backendUrl + '/api/staff/register',
                { name, email, password, phone, branchId },
                { headers: { aToken } }
            )
            if (data.success) {
                toast.success(t('addRec.created'))
                setName(''); setEmail(''); setPassword(''); setPhone('')
            } else {
                toast.error(data.message ? translateApiMessage(data.message) : t('addRec.failed'))
            }
        } catch (error) {
            toastApiError(error, 'addRec.failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='m-5 w-full max-w-md'>
            <p className='mb-3 text-lg font-medium'>{t('addRec.heading')}</p>
            <div className='bg-white border rounded-xl p-6'>
        <form onSubmit={handleSubmit} className='flex flex-col gap-3 text-xs'>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1' htmlFor='signup-name'>
                                {t('addRec.fullName')}
                            </label>
                            <input
                                id='signup-name'
                                type='text'
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={t('addRec.fullNamePh')}
                                className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                required
                            />
                        </div>

                        <div>
                            <label className='block font-medium text-gray-700 mb-1' htmlFor='signup-email'>
                                {t('addRec.email')}
                            </label>
                            <input
                                id='signup-email'
                                type='email'
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder='receptionist@clinic.com'
                                className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                required
                            />
                        </div>

                        <div>
                            <label className='block font-medium text-gray-700 mb-1' htmlFor='signup-password'>
                                {t('login.password')}
                            </label>
                            <input
                                id='signup-password'
                                type='password'
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder='••••••••'
                                className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                                required
                            />
                        </div>

                        <div>
                            <label className='block font-medium text-gray-700 mb-1' htmlFor='signup-phone'>
                                {t('addRec.phone')}
                            </label>
                            <input
                                id='signup-phone'
                                type='tel'
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder='+1 234 567 8900'
                                className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary'
                            />
                        </div>

                        <div>
                            <label className='block font-medium text-gray-700 mb-1' htmlFor='signup-branch'>
                                {t('addRec.branch')}
                            </label>
                            <select
                                id='signup-branch'
                                value={branchId}
                                onChange={(e) => setBranchId(e.target.value)}
                                className='w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary bg-white'
                                required
                            >
                                {branches.length === 0 ? (
                                    <option value=''>{t('branches.loading')}</option>
                                ) : (
                                    branches.map((b) => (
                                        <option key={b._id} value={b._id}>
                                            {b.name} {b.address ? `(${typeof b.address === 'object' ? b.address.line1 : b.address})` : ''}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>

                        <button
                            type='submit'
                            disabled={loading}
                            className='w-full bg-primary text-white py-2.5 rounded-lg text-xs font-semibold hover:bg-primary/90 transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-3 cursor-pointer'
                        >
                            {loading ? t('addRec.creating') : t('addRec.create')}
                        </button>
        </form>
            </div>
        </div>
    )
}

export default AddReceptionist
