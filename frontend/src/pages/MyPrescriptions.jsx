import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { FiArrowLeft, FiPrinter } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const MyPrescriptions = () => {
    const { backendUrl, token } = useContext(AppContext)
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()

    const [prescriptions, setPrescriptions] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchMyPrescriptions = async () => {
        const authToken = localStorage.getItem('token') || token
        if (!authToken) {
            toast.error(t('prescriptions.loginToView'))
            return navigate('/login')
        }

        try {
            setLoading(true)
            const headers = {
                token: authToken,
                Authorization: `Bearer ${authToken}`
            }

            const { data } = await axios.get(backendUrl + '/api/visit/prescriptions/mine', { headers })

            if (data.success) {
                setPrescriptions(data.prescriptions || [])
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
        fetchMyPrescriptions()
    }, [backendUrl, token])

    const formatDate = (dateStr) => {
        if (!dateStr) return t('common.na')
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    const hasValue = (v) => v !== undefined && v !== null && v !== ''
    const hasSpectacleRx = (spec) =>
        !!spec && ['OD', 'OS'].some((e) => spec[e] && ['sphere', 'cylinder', 'axis'].some((k) => hasValue(spec[e][k])))

    return (
        <div className='max-w-4xl mx-auto'>
            <div className='flex items-center justify-between pb-3 mt-12 border-b'>
                <p className='text-lg font-medium text-gray-600'>{t('prescriptions.heading')}</p>
                <button
                    onClick={() => navigate('/my-medical-profile')}
                    className='text-xs text-blue-600 hover:underline cursor-pointer flex items-center gap-1'
                >
                    <FiArrowLeft />
                    <span>{t('prescriptions.backToMedical')}</span>
                </button>
            </div>

            {loading ? (
                <p className='py-8 text-center text-gray-500 text-sm'>{t('prescriptions.loading')}</p>
            ) : prescriptions.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-12 gap-3 text-center'>
                    <p className='text-gray-500 font-medium'>{t('prescriptions.none')}</p>
                    <p className='text-xs text-gray-400 max-w-sm'>
                        {t('prescriptions.noneHint')}
                    </p>
                </div>
            ) : (
                <div className='divide-y divide-gray-200 mt-4 space-y-6'>
                    {prescriptions.map((item) => (
                        <div key={item._id} className='pt-6 first:pt-0 space-y-4'>
                            {/* Card Header */}
                            <div className='flex flex-col sm:flex-row sm:items-center justify-between bg-gray-50 p-4 rounded-lg border gap-2'>
                                <div>
                                    <p className='text-base font-semibold text-gray-800'>
                                        {t('prescriptions.doctor', { name: item.doctorId?.name || t('prescriptions.defaultDoctor') })}
                                    </p>
                                    <p className='text-xs text-gray-500'>{item.doctorId?.speciality || t('specialities.Ophthalmology')}</p>
                                </div>
                                <div className='text-xs text-gray-600 space-y-0.5 text-left sm:text-right'>
                                    <p><span className='font-medium'>{t('prescriptions.visitNo')}</span> {item.visitId?.visitNo || 'N/A'}</p>
                                    <p><span className='font-medium'>{t('prescriptions.prescribed')}</span> {formatDate(item.prescriptionDate || item.createdAt)}</p>
                                    {item.validUntil && (
                                        <p className='text-blue-600 font-medium'>{t('prescriptions.validUntil', { date: formatDate(item.validUntil) })}</p>
                                    )}
                                    <button
                                        onClick={() => window.open(`/prescription/${item._id}`, '_blank')}
                                        className='mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-primary px-3 py-1.5 rounded-md cursor-pointer'
                                    >
                                        <FiPrinter /> {t('rx.print')}
                                    </button>
                                </div>
                            </div>

                            {/* Medications */}
                            {item.medications && item.medications.length > 0 && (
                                <div>
                                    <p className='text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2'>{t('prescriptions.medications')}</p>
                                    <div className='overflow-x-auto border rounded-lg'>
                                        <table className='w-full text-xs text-left text-gray-600'>
                                            <thead className='bg-gray-100 text-gray-700 font-semibold border-b'>
                                                <tr>
                                                    <th className='p-2.5'>{t('prescriptions.medication')}</th>
                                                    <th className='p-2.5'>{t('prescriptions.dose')}</th>
                                                    <th className='p-2.5'>{t('prescriptions.frequency')}</th>
                                                    <th className='p-2.5'>{t('prescriptions.duration')}</th>
                                                </tr>
                                            </thead>
                                            <tbody className='divide-y'>
                                                {item.medications.map((med, idx) => (
                                                    <tr key={idx} className='hover:bg-gray-50'>
                                                        <td className='p-2.5 font-medium text-gray-800'>{med.name}</td>
                                                        <td className='p-2.5'>{med.dose || '-'}</td>
                                                        <td className='p-2.5'>{med.frequency || '-'}</td>
                                                        <td className='p-2.5'>{med.duration || '-'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Spectacle Rx */}
                            {hasSpectacleRx(item.spectacleRx) && (
                                <div>
                                    <p className='text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2'>{t('prescriptions.spectacle')}</p>
                                    <div className='overflow-x-auto border rounded-lg'>
                                        <table className='w-full text-xs text-center text-gray-600'>
                                            <thead className='bg-gray-100 text-gray-700 font-semibold border-b'>
                                                <tr>
                                                    <th className='p-2.5 text-left'>{t('prescriptions.eye')}</th>
                                                    <th className='p-2.5'>{t('prescriptions.sphere')}</th>
                                                    <th className='p-2.5'>{t('prescriptions.cylinder')}</th>
                                                    <th className='p-2.5'>{t('prescriptions.axis')}</th>
                                                </tr>
                                            </thead>
                                            <tbody className='divide-y'>
                                                <tr>
                                                    <td className='p-2.5 font-semibold text-left text-gray-800'>{t('prescriptions.rightEye')}</td>
                                                    <td className='p-2.5'>{item.spectacleRx.OD?.sphere ?? '-'}</td>
                                                    <td className='p-2.5'>{item.spectacleRx.OD?.cylinder ?? '-'}</td>
                                                    <td className='p-2.5'>{item.spectacleRx.OD?.axis ?? '-'}</td>
                                                </tr>
                                                <tr>
                                                    <td className='p-2.5 font-semibold text-left text-gray-800'>{t('prescriptions.leftEye')}</td>
                                                    <td className='p-2.5'>{item.spectacleRx.OS?.sphere ?? '-'}</td>
                                                    <td className='p-2.5'>{item.spectacleRx.OS?.cylinder ?? '-'}</td>
                                                    <td className='p-2.5'>{item.spectacleRx.OS?.axis ?? '-'}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Instructions */}
                            {item.instructions && (
                                <div className='p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900'>
                                    <span className='font-semibold'>{t('prescriptions.instructions')}</span> {item.instructions}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default MyPrescriptions
