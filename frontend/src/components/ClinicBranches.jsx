import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { FiCalendar, FiClock } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const ClinicBranches = () => {
    const { backendUrl } = useContext(AppContext)
    const { t } = useTranslation()
    const [branches, setBranches] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchBranches = async () => {
        try {
            setLoading(true)
            const { data } = await axios.get(backendUrl + '/api/branch/list')
            if (data.success) {
                setBranches(data.branches || [])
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

    useEffect(() => {
        fetchBranches()
    }, [backendUrl])

    const formatWorkingDays = (days) => {
        if (!days || days.length === 0) return t('branches.defaultDays')
        if (Array.isArray(days)) {
            if (days.length > 2) return `${t('days.' + days[0])} - ${t('days.' + days[days.length - 1])}`
            return days.map((d) => t('days.' + d)).join(', ')
        }
        return days
    }

    const formatWorkingHours = (hours) => {
        if (!hours) return t('branches.defaultHours')
        if (typeof hours === 'string') return hours
        if (hours.open && hours.close) return `${hours.open} - ${hours.close}`
        return t('branches.defaultHours')
    }

    return (
        <div className='my-16 text-[#262626] md:mx-10 space-y-6'>
            <div className='text-center space-y-2'>
                <h2 className='text-3xl font-medium'>{t('branches.heading')}</h2>
                <p className='sm:w-1/2 mx-auto text-center text-sm text-gray-600'>
                    {t('branches.subheading')}
                </p>
            </div>

            {loading ? (
                <p className='py-8 text-center text-gray-500 text-sm'>{t('branches.loading')}</p>
            ) : branches.length === 0 ? (
                <p className='py-8 text-center text-gray-400 text-sm'>{t('branches.empty')}</p>
            ) : (
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4'>
                    {branches.map((branch) => (
                        <div key={branch._id} className='bg-white border border-[#C9D8FF] rounded-xl p-6 shadow-sm hover:shadow-md transition-all space-y-3'>
                            <div className='flex items-center justify-between border-b pb-3'>
                                <h3 className='text-lg font-bold text-gray-800'>{branch.name}</h3>
                                {branch.code && (
                                    <span className='text-xs px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-semibold'>
                                        {branch.code}
                                    </span>
                                )}
                            </div>

                            <div className='text-xs text-gray-600 space-y-2'>
                                <div>
                                    <p className='font-semibold text-gray-700'>{t('branches.address')}</p>
                                    <p className='text-gray-600 mt-0.5'>
                                        {typeof branch.address === 'object'
                                            ? `${branch.address.line1 || ''} ${branch.address.line2 || ''}`
                                            : branch.address || t('branches.noAddress')}
                                    </p>
                                </div>

                                {branch.phone && (
                                    <div>
                                        <p className='font-semibold text-gray-700'>{t('branches.phone')}</p>
                                        <p className='text-gray-600 mt-0.5' dir="ltr">{branch.phone}</p>
                                    </div>
                                )}

                                <div className='pt-2 border-t flex items-center justify-between text-[11px] text-gray-500'>
                                    <span className='flex items-center gap-1.5'>
                                        <FiCalendar className='text-primary text-xs shrink-0' />
                                        {formatWorkingDays(branch.workingDays)}
                                    </span>
                                    <span className='flex items-center gap-1.5'>
                                        <FiClock className='text-primary text-xs shrink-0' />
                                        {formatWorkingHours(branch.workingHours)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default ClinicBranches
