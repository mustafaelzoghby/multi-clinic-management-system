import React, { useContext, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { DoctorContext } from '../../context/DoctorContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { FiPlus, FiX, FiArrowLeft, FiEye, FiCalendar, FiCheckCircle, FiUser, FiPhone, FiMapPin, FiPrinter } from 'react-icons/fi'
import { TbEyeglass } from 'react-icons/tb'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../../utils/apiError'

const DoctorVisitDetails = () => {
    const { visitId } = useParams()
    const navigate = useNavigate()
    const { dToken, backendUrl } = useContext(DoctorContext)
    const { t, i18n } = useTranslation()

    const [visitData, setVisitData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('exam') // 'exam' | 'prescription' | 'followup' | 'close'

    // The eye examination workflow only applies to ophthalmology doctors
    const isEyeSpecialist = /ophthalm/i.test(visitData?.doctorId?.speciality || '')

    // Form states
    // 1. Eye Exam
    const [exam, setExam] = useState({
        visualAcuity: { OD: '', OS: '' },
        refraction: {
            OD: { sphere: '', cylinder: '', axis: '', add: '' },
            OS: { sphere: '', cylinder: '', axis: '', add: '' },
        },
        iop: { OD: '', OS: '' },
        pupilReaction: '',
        slitLampFindings: '',
        fundusFindings: '',
        octNotes: '',
        otherTests: '',
        clinicalImpression: '',
        recommendations: '',
    })

    // 2. Prescription
    const [medications, setMedications] = useState([
        { name: '', dose: '', frequency: '', duration: '' },
    ])
    const [spectacleRx, setSpectacleRx] = useState({
        OD: { sphere: '', cylinder: '', axis: '' },
        OS: { sphere: '', cylinder: '', axis: '' },
    })
    const [instructions, setInstructions] = useState('')
    const [validUntil, setValidUntil] = useState('')

    // 3. Follow-Up
    const [followUp, setFollowUp] = useState({
        dueDate: '',
        reason: '',
        priority: 'normal',
        notes: '',
    })

    // 4. Close Visit
    const [diagnosisSummary, setDiagnosisSummary] = useState('')
    const [doctorNotes, setDoctorNotes] = useState('')

    // Submitting states
    const [submittingExam, setSubmittingExam] = useState(false)
    const [submittingRx, setSubmittingRx] = useState(false)
    const [savedRx, setSavedRx] = useState([])
    const [submittingFollowUp, setSubmittingFollowUp] = useState(false)
    const [submittingClose, setSubmittingClose] = useState(false)

    const getAuthHeaders = () => {
        const token = dToken || localStorage.getItem('dToken')
        return {
            dToken: token,
            Authorization: `Bearer ${token}`,
        }
    }

    const fetchSavedRx = async () => {
        try {
            const { data } = await axios.get(backendUrl + `/api/visit/${visitId}/prescriptions`, {
                headers: getAuthHeaders(),
            })
            if (data.success) setSavedRx(data.prescriptions || [])
        } catch (error) {
            console.log(error)
        }
    }

    const fetchVisitDetails = async () => {
        try {
            setLoading(true)
            const { data } = await axios.get(backendUrl + `/api/visit/${visitId}`, {
                headers: getAuthHeaders(),
            })

            if (data.success) {
                setVisitData(data.visit)
                fetchSavedRx()
                if (data.visit.diagnosisSummary) setDiagnosisSummary(data.visit.diagnosisSummary)
                if (data.visit.doctorNotes) setDoctorNotes(data.visit.doctorNotes)

                if (data.examination) {
                    setExam((prev) => ({
                        ...prev,
                        ...data.examination,
                        visualAcuity: data.examination.visualAcuity || prev.visualAcuity,
                        refraction: data.examination.refraction || prev.refraction,
                        iop: data.examination.iop || prev.iop,
                    }))
                }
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
        if (visitData && !isEyeSpecialist && activeTab === 'exam') {
            setActiveTab('prescription')
        }
    }, [visitData, isEyeSpecialist, activeTab])

    useEffect(() => {
        if (visitId) {
            fetchVisitDetails()
        }
    }, [visitId])

    // Medication handlers
    const handleAddMedication = () => {
        setMedications([...medications, { name: '', dose: '', frequency: '', duration: '' }])
    }

    const handleRemoveMedication = (index) => {
        setMedications(medications.filter((_, i) => i !== index))
    }

    const handleMedicationChange = (index, field, value) => {
        const updated = [...medications]
        updated[index][field] = value
        setMedications(updated)
    }

    // Submit actions
    const handleSaveExam = async (e) => {
        e.preventDefault()
        try {
            setSubmittingExam(true)
            const { data } = await axios.post(
                backendUrl + `/api/visit/${visitId}/exam`,
                exam,
                { headers: getAuthHeaders() }
            )

            if (data.success) {
                toast.success(t('visit.examSaved'))
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        } finally {
            setSubmittingExam(false)
        }
    }

    const handleSavePrescription = async (e) => {
        e.preventDefault()
        try {
            setSubmittingRx(true)
            const payload = {
                medications: medications.filter((m) => m.name.trim() !== ''),
                spectacleRx,
                instructions,
                validUntil: validUntil || undefined,
            }

            const { data } = await axios.post(
                backendUrl + `/api/visit/${visitId}/prescription`,
                payload,
                { headers: getAuthHeaders() }
            )

            if (data.success) {
                toast.success(t('visit.rxSaved'))
                fetchSavedRx()
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        } finally {
            setSubmittingRx(false)
        }
    }

    const handleSaveFollowUp = async (e) => {
        e.preventDefault()
        if (!followUp.dueDate) {
            return toast.error(t('visit.dueDateRequired'))
        }

        try {
            setSubmittingFollowUp(true)
            const { data } = await axios.post(
                backendUrl + `/api/visit/${visitId}/followup`,
                followUp,
                { headers: getAuthHeaders() }
            )

            if (data.success) {
                toast.success(t('visit.followUpSaved'))
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        } finally {
            setSubmittingFollowUp(false)
        }
    }

    const handleCloseVisit = async (e) => {
        e.preventDefault()
        try {
            setSubmittingClose(true)
            const { data } = await axios.patch(
                backendUrl + `/api/visit/${visitId}/close`,
                { diagnosisSummary, doctorNotes },
                { headers: getAuthHeaders() }
            )

            if (data.success) {
                toast.success(t('visit.closed'))
                navigate('/doctor-open-visits')
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            console.log(error)
            toastApiError(error)
        } finally {
            setSubmittingClose(false)
        }
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return t('common.na')
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    if (loading) {
        return <div className='w-full max-w-6xl m-5 p-8 text-center text-gray-500'>{t('visit.loading')}</div>
    }

    if (!visitData) {
        return <div className='w-full max-w-6xl m-5 p-8 text-center text-red-500'>{t('visit.notFound')}</div>
    }

    return (
        <div className='p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl'>
            {/* Top Navigation */}
            <div>
                <button
                    onClick={() => navigate('/doctor-open-visits')}
                    className='text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1.5 transition-colors cursor-pointer mb-1'
                >
                    <FiArrowLeft /> {t('visit.back')}
                </button>
            </div>

            {/* Header info card */}
            <div className='bg-white border border-[#C9D8FF] rounded-xl p-6 shadow-sm space-y-4'>
                <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4'>
                    <div>
                        <div className='flex items-center gap-3 flex-wrap'>
                            <h2 className='text-2xl font-bold text-gray-800'>
                                {visitData.patientId?.name || t('openVisits.unknownPatient')}
                            </h2>
                            <span className='px-3 py-0.5 text-xs font-bold rounded-full bg-blue-50 text-primary border border-blue-200'>
                                {visitData.visitNo || t('openVisits.visitFallback')}
                            </span>
                            <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${visitData.status === 'open' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                {t('visit.status', { status: visitData.status })}
                            </span>
                        </div>
                        <div className='flex items-center gap-4 text-xs text-gray-500 mt-2 flex-wrap'>
                            {visitData.patientId?.patientId && (
                                <span className='flex items-center gap-1'>
                                    <FiUser className='text-gray-400' /> {t('openVisits.id')} <strong className='text-gray-700'>{visitData.patientId.patientId}</strong>
                                </span>
                            )}
                            {visitData.patientId?.phone && (
                                <span className='flex items-center gap-1'>
                                    <FiPhone className='text-gray-400' /> {visitData.patientId.phone}
                                </span>
                            )}
                            {visitData.patientId?.gender && (
                                <span>{t('visit.gender')} <strong className='text-gray-700 capitalize'>{visitData.patientId.gender}</strong></span>
                            )}
                        </div>
                    </div>
                    <div className='text-xs text-gray-600 sm:text-right space-y-1'>
                        <p className='flex sm:justify-end items-center gap-1.5'>
                            <FiMapPin className='text-gray-400' />
                            <span>{t('openVisits.branch')} <strong className='text-gray-800'>{visitData.branchId?.name || t('common.na')}</strong></span>
                        </p>
                        <p className='flex sm:justify-end items-center gap-1.5'>
                            <FiCalendar className='text-gray-400' />
                            <span>{t('visit.date', { date: formatDate(visitData.visitDate) })}</span>
                        </p>
                    </div>
                </div>

                {visitData.chiefComplaint && (
                    <div className='text-xs text-gray-700 bg-amber-50/70 border border-amber-200 p-3 rounded-lg'>
                        <span className='font-semibold text-amber-900'>{t('openVisits.chiefComplaint')}</span> <span className='text-amber-800'>{visitData.chiefComplaint}</span>
                    </div>
                )}
            </div>

            {/* Navigation Tabs */}
            <div className='flex border-b border-gray-200 bg-white rounded-t-xl overflow-x-auto shadow-2xs'>
                {isEyeSpecialist && (
                    <button
                        onClick={() => setActiveTab('exam')}
                        className={`flex items-center gap-2 px-6 py-3.5 text-xs font-semibold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === 'exam' ? 'border-primary text-primary bg-blue-50/40' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50/50'}`}
                    >
                        <FiEye className='text-sm' />
                        <span>{t('visit.tabExam')}</span>
                    </button>
                )}
                <button
                    onClick={() => setActiveTab('prescription')}
                    className={`flex items-center gap-2 px-6 py-3.5 text-xs font-semibold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === 'prescription' ? 'border-primary text-primary bg-blue-50/40' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50/50'}`}
                >
                    <TbEyeglass className='text-base' />
                    <span>{isEyeSpecialist ? '2.' : '1.'} {t('visit.tabPrescription')}</span>
                </button>
                <button
                    onClick={() => setActiveTab('followup')}
                    className={`flex items-center gap-2 px-6 py-3.5 text-xs font-semibold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === 'followup' ? 'border-primary text-primary bg-blue-50/40' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50/50'}`}
                >
                    <FiCalendar className='text-sm' />
                    <span>{isEyeSpecialist ? '3.' : '2.'} {t('visit.tabFollowUp')}</span>
                </button>
                <button
                    onClick={() => setActiveTab('close')}
                    className={`flex items-center gap-2 px-6 py-3.5 text-xs font-semibold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === 'close' ? 'border-primary text-primary bg-blue-50/40' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50/50'}`}
                >
                    <FiCheckCircle className='text-sm' />
                    <span>{isEyeSpecialist ? '4.' : '3.'} {t('visit.tabClose')}</span>
                </button>
            </div>

            {/* Tab 1: Eye Examination */}
            {isEyeSpecialist && activeTab === 'exam' && (
                <form onSubmit={handleSaveExam} className='bg-white border border-t-0 border-gray-200 rounded-b-xl p-6 sm:p-8 shadow-sm space-y-6'>
                    <p className='text-base font-semibold text-gray-800 border-b pb-2'>{t('visit.examDetails')}</p>

                    {/* Visual Acuity & IOP */}
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                        {/* Visual Acuity */}
                        <div className='space-y-3 p-4 bg-gray-50 rounded-lg border'>
                            <p className='text-xs font-bold text-gray-700 uppercase tracking-wider'>{t('visit.visualAcuity')}</p>
                            <div className='grid grid-cols-2 gap-3'>
                                <div>
                                    <label className='block text-xs font-medium text-gray-600 mb-1'>{t('visit.odRight')}</label>
                                    <input
                                        type='text'
                                        value={exam.visualAcuity?.OD || ''}
                                        onChange={(e) => setExam({ ...exam, visualAcuity: { ...exam.visualAcuity, OD: e.target.value } })}
                                        placeholder='e.g. 6/6'
                                        className='w-full border rounded px-3 py-1.5 text-xs focus:outline-none focus:border-primary'
                                    />
                                </div>
                                <div>
                                    <label className='block text-xs font-medium text-gray-600 mb-1'>{t('visit.osLeft')}</label>
                                    <input
                                        type='text'
                                        value={exam.visualAcuity?.OS || ''}
                                        onChange={(e) => setExam({ ...exam, visualAcuity: { ...exam.visualAcuity, OS: e.target.value } })}
                                        placeholder='e.g. 6/6'
                                        className='w-full border rounded px-3 py-1.5 text-xs focus:outline-none focus:border-primary'
                                    />
                                </div>
                            </div>
                        </div>

                        {/* IOP */}
                        <div className='space-y-3 p-4 bg-gray-50 rounded-lg border'>
                            <p className='text-xs font-bold text-gray-700 uppercase tracking-wider'>{t('visit.iop')}</p>
                            <div className='grid grid-cols-2 gap-3'>
                                <div>
                                    <label className='block text-xs font-medium text-gray-600 mb-1'>{t('visit.odMmhg')}</label>
                                    <input
                                        type='number'
                                        step='any'
                                        value={exam.iop?.OD || ''}
                                        onChange={(e) => setExam({ ...exam, iop: { ...exam.iop, OD: e.target.value } })}
                                        placeholder='e.g. 15'
                                        className='w-full border rounded px-3 py-1.5 text-xs focus:outline-none focus:border-primary'
                                    />
                                </div>
                                <div>
                                    <label className='block text-xs font-medium text-gray-600 mb-1'>{t('visit.osMmhg')}</label>
                                    <input
                                        type='number'
                                        step='any'
                                        value={exam.iop?.OS || ''}
                                        onChange={(e) => setExam({ ...exam, iop: { ...exam.iop, OS: e.target.value } })}
                                        placeholder='e.g. 15'
                                        className='w-full border rounded px-3 py-1.5 text-xs focus:outline-none focus:border-primary'
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Refraction */}
                    <div className='p-4 bg-gray-50 rounded-lg border space-y-3'>
                        <p className='text-xs font-bold text-gray-700 uppercase tracking-wider'>{t('visit.refraction')}</p>
                        <div className='overflow-x-auto'>
                            <table className='w-full text-xs text-center border-collapse'>
                                <thead>
                                    <tr className='bg-gray-200 text-gray-700'>
                                        <th className='p-2 text-left'>{t('prescriptions.eye')}</th>
                                        <th className='p-2'>{t('prescriptions.sphere')}</th>
                                        <th className='p-2'>{t('prescriptions.cylinder')}</th>
                                        <th className='p-2'>{t('prescriptions.axis')}</th>
                                        <th className='p-2'>{t('visit.add')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className='border-b'>
                                        <td className='p-2 font-semibold text-left'>{t('prescriptions.rightEye')}</td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OD?.sphere || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OD: { ...exam.refraction.OD, sphere: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OD?.cylinder || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OD: { ...exam.refraction.OD, cylinder: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OD?.axis || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OD: { ...exam.refraction.OD, axis: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OD?.add || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OD: { ...exam.refraction.OD, add: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className='p-2 font-semibold text-left'>{t('prescriptions.leftEye')}</td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OS?.sphere || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OS: { ...exam.refraction.OS, sphere: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OS?.cylinder || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OS: { ...exam.refraction.OS, cylinder: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OS?.axis || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OS: { ...exam.refraction.OS, axis: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={exam.refraction?.OS?.add || ''} onChange={(e) => setExam({ ...exam, refraction: { ...exam.refraction, OS: { ...exam.refraction.OS, add: e.target.value } } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Examination Text Fields */}
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-xs'>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.pupil')}</label>
                            <textarea rows='2' value={exam.pupilReaction} onChange={(e) => setExam({ ...exam, pupilReaction: e.target.value })} className='w-full border rounded p-2 focus:outline-none focus:border-primary' placeholder={t('visit.pupilPh')} />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.slitLamp')}</label>
                            <textarea rows='2' value={exam.slitLampFindings} onChange={(e) => setExam({ ...exam, slitLampFindings: e.target.value })} className='w-full border rounded p-2 focus:outline-none focus:border-primary' placeholder={t('visit.slitLampPh')} />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.fundus')}</label>
                            <textarea rows='2' value={exam.fundusFindings} onChange={(e) => setExam({ ...exam, fundusFindings: e.target.value })} className='w-full border rounded p-2 focus:outline-none focus:border-primary' placeholder={t('visit.fundusPh')} />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.oct')}</label>
                            <textarea rows='2' value={exam.octNotes} onChange={(e) => setExam({ ...exam, octNotes: e.target.value })} className='w-full border rounded p-2 focus:outline-none focus:border-primary' placeholder={t('visit.octPh')} />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.otherTests')}</label>
                            <textarea rows='2' value={exam.otherTests} onChange={(e) => setExam({ ...exam, otherTests: e.target.value })} className='w-full border rounded p-2 focus:outline-none focus:border-primary' placeholder={t('visit.otherTestsPh')} />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.impression')}</label>
                            <textarea rows='2' value={exam.clinicalImpression} onChange={(e) => setExam({ ...exam, clinicalImpression: e.target.value })} className='w-full border rounded p-2 focus:outline-none focus:border-primary' placeholder={t('visit.impressionPh')} />
                        </div>
                    </div>

                    <div>
                        <label className='block text-xs font-medium text-gray-700 mb-1'>{t('visit.recommendations')}</label>
                        <textarea rows='2' value={exam.recommendations} onChange={(e) => setExam({ ...exam, recommendations: e.target.value })} className='w-full border rounded p-2 text-xs focus:outline-none focus:border-primary' placeholder={t('visit.recommendationsPh')} />
                    </div>

                    <button
                        type='submit'
                        disabled={submittingExam}
                        className='bg-primary text-white px-8 py-2.5 rounded-lg text-xs font-semibold hover:bg-primary/90 transition-all disabled:opacity-60 cursor-pointer'
                    >
                        {submittingExam ? t('visit.savingExam') : t('visit.saveExam')}
                    </button>
                </form>
            )}

            {/* Tab 2: Prescription */}
            {activeTab === 'prescription' && (
                <>
                <form onSubmit={handleSavePrescription} className='bg-white border border-t-0 border-gray-200 rounded-b-xl p-6 sm:p-8 shadow-sm space-y-6'>
                    <p className='text-base font-semibold text-gray-800 border-b pb-2'>{t('visit.rxDetails')}</p>

                    {/* Dynamic Medications List */}
                    <div className='space-y-3'>
                        <div className='flex items-center justify-between'>
                            <p className='text-xs font-bold text-gray-700 uppercase tracking-wider'>{t('prescriptions.medications')}</p>
                            <button
                                type='button'
                                onClick={handleAddMedication}
                                className='text-xs px-3 py-1 bg-blue-50 text-primary border border-blue-200 rounded hover:bg-blue-100 transition-all cursor-pointer font-medium flex items-center gap-1'
                            >
                                <FiPlus className='text-sm' />
                                <span>{t('visit.addMedication')}</span>
                            </button>
                        </div>

                        {medications.map((med, index) => (
                            <div key={index} className='grid grid-cols-1 sm:grid-cols-4 gap-2 items-center bg-gray-50 p-3 rounded border'>
                                <input
                                    type='text'
                                    placeholder={t('visit.medNamePh')}
                                    value={med.name}
                                    onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                                    className='border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-primary'
                                />
                                <input
                                    type='text'
                                    placeholder={t('visit.dosePh')}
                                    value={med.dose}
                                    onChange={(e) => handleMedicationChange(index, 'dose', e.target.value)}
                                    className='border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-primary'
                                />
                                <input
                                    type='text'
                                    placeholder={t('visit.frequencyPh')}
                                    value={med.frequency}
                                    onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                                    className='border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-primary'
                                />
                                <div className='flex items-center gap-2'>
                                    <input
                                        type='text'
                                        placeholder={t('visit.durationPh')}
                                        value={med.duration}
                                        onChange={(e) => handleMedicationChange(index, 'duration', e.target.value)}
                                        className='w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-primary'
                                    />
                                    {medications.length > 1 && (
                                        <button
                                            type='button'
                                            onClick={() => handleRemoveMedication(index)}
                                            className='text-red-500 hover:text-red-700 text-xs p-1 rounded hover:bg-red-50 transition-colors'
                                            title={t('visit.removeMedication')}
                                        >
                                            <FiX className='w-4 h-4' />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Spectacle Rx */}
                    {isEyeSpecialist && (
                    <div className='p-4 bg-gray-50 rounded-lg border space-y-3'>
                        <p className='text-xs font-bold text-gray-700 uppercase tracking-wider'>{t('visit.spectacleOptional')}</p>
                        <div className='overflow-x-auto'>
                            <table className='w-full text-xs text-center border-collapse'>
                                <thead>
                                    <tr className='bg-gray-200 text-gray-700'>
                                        <th className='p-2 text-left'>{t('prescriptions.eye')}</th>
                                        <th className='p-2'>{t('prescriptions.sphere')}</th>
                                        <th className='p-2'>{t('prescriptions.cylinder')}</th>
                                        <th className='p-2'>{t('prescriptions.axis')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className='border-b'>
                                        <td className='p-2 font-semibold text-left'>{t('prescriptions.rightEye')}</td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={spectacleRx.OD?.sphere || ''} onChange={(e) => setSpectacleRx({ ...spectacleRx, OD: { ...spectacleRx.OD, sphere: e.target.value } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={spectacleRx.OD?.cylinder || ''} onChange={(e) => setSpectacleRx({ ...spectacleRx, OD: { ...spectacleRx.OD, cylinder: e.target.value } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={spectacleRx.OD?.axis || ''} onChange={(e) => setSpectacleRx({ ...spectacleRx, OD: { ...spectacleRx.OD, axis: e.target.value } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className='p-2 font-semibold text-left'>{t('prescriptions.leftEye')}</td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={spectacleRx.OS?.sphere || ''} onChange={(e) => setSpectacleRx({ ...spectacleRx, OS: { ...spectacleRx.OS, sphere: e.target.value } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={spectacleRx.OS?.cylinder || ''} onChange={(e) => setSpectacleRx({ ...spectacleRx, OS: { ...spectacleRx.OS, cylinder: e.target.value } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                        <td className='p-1'>
                                            <input type='number' step='any' value={spectacleRx.OS?.axis || ''} onChange={(e) => setSpectacleRx({ ...spectacleRx, OS: { ...spectacleRx.OS, axis: e.target.value } })} className='w-full border rounded px-2 py-1 text-center text-xs' />
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    )}

                    {/* Instructions & Valid Until */}
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-xs'>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.instructions')}</label>
                            <textarea
                                rows='2'
                                value={instructions}
                                onChange={(e) => setInstructions(e.target.value)}
                                placeholder={t('visit.instructionsPh')}
                                className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                            />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.validUntil')}</label>
                            <input
                                type='date'
                                value={validUntil}
                                onChange={(e) => setValidUntil(e.target.value)}
                                className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                            />
                        </div>
                    </div>

                    <button
                        type='submit'
                        disabled={submittingRx}
                        className='bg-primary text-white px-8 py-2.5 rounded-lg text-xs font-semibold hover:bg-primary/90 transition-all disabled:opacity-60 cursor-pointer'
                    >
                        {submittingRx ? t('visit.savingRx') : t('visit.saveRx')}
                    </button>
                </form>

                <div className='bg-white border border-t-0 border-gray-200 rounded-b-xl p-6 sm:p-8 shadow-sm space-y-3 text-xs'>
                    <p className='text-base font-semibold text-gray-800 border-b pb-2'>{t('rx.savedRx')}</p>
                    {savedRx.length === 0 ? (
                        <p className='text-gray-500'>{t('rx.noSavedRx')}</p>
                    ) : (
                        savedRx.map((rx, i) => (
                            <div key={rx._id} className='flex items-center justify-between bg-gray-50 border rounded-lg p-3'>
                                <div className='text-gray-700'>
                                    <p className='font-semibold'>#{savedRx.length - i} - {(rx.medications || []).map((m) => m.name).filter(Boolean).join(', ') || '-'}</p>
                                    <p className='text-gray-500'>{new Date(rx.prescriptionDate || rx.createdAt).toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                                </div>
                                <button
                                    type='button'
                                    onClick={() => window.open(`/prescription/${rx._id}`, '_blank')}
                                    className='inline-flex items-center gap-1.5 text-xs font-medium text-white bg-primary px-3 py-1.5 rounded-md cursor-pointer'
                                >
                                    <FiPrinter /> {t('rx.print')}
                                </button>
                            </div>
                        ))
                    )}
                </div>
                </>
            )}

            {/* Tab 3: Follow-Up */}
            {activeTab === 'followup' && (
                <form onSubmit={handleSaveFollowUp} className='bg-white border border-t-0 border-gray-200 rounded-b-xl p-6 sm:p-8 shadow-sm space-y-4 text-xs'>
                    <p className='text-base font-semibold text-gray-800 border-b pb-2'>{t('visit.scheduleFollowUp')}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.dueDate')}</label>
                            <input
                                type='date'
                                value={followUp.dueDate}
                                onChange={(e) => setFollowUp({ ...followUp, dueDate: e.target.value })}
                                className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                                required
                            />
                        </div>
                        <div>
                            <label className='block font-medium text-gray-700 mb-1'>{t('visit.priority')}</label>
                            <select
                                value={followUp.priority}
                                onChange={(e) => setFollowUp({ ...followUp, priority: e.target.value })}
                                className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                            >
                                <option value='low'>{t('followups.low2')}</option>
                                <option value='normal'>{t('followups.normal2')}</option>
                                <option value='high'>{t('followups.high2')}</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className='block font-medium text-gray-700 mb-1'>{t('visit.followUpReason')}</label>
                        <input
                            type='text'
                            value={followUp.reason}
                            onChange={(e) => setFollowUp({ ...followUp, reason: e.target.value })}
                            placeholder={t('visit.followUpReasonPh')}
                            className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                        />
                    </div>

                    <div>
                        <label className='block font-medium text-gray-700 mb-1'>{t('visit.additionalNotes')}</label>
                        <textarea
                            rows='3'
                            value={followUp.notes}
                            onChange={(e) => setFollowUp({ ...followUp, notes: e.target.value })}
                            placeholder={t('visit.additionalNotesPh')}
                            className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                        />
                    </div>

                    <button
                        type='submit'
                        disabled={submittingFollowUp}
                        className='bg-primary text-white px-8 py-2.5 rounded-lg text-xs font-semibold hover:bg-primary/90 transition-all disabled:opacity-60 cursor-pointer'
                    >
                        {submittingFollowUp ? t('visit.scheduling') : t('visit.scheduleBtn')}
                    </button>
                </form>
            )}

            {/* Tab 4: Diagnosis & Close Visit */}
            {activeTab === 'close' && (
                <form onSubmit={handleCloseVisit} className='bg-white border border-t-0 border-gray-200 rounded-b-xl p-6 sm:p-8 shadow-sm space-y-4 text-xs'>
                    <p className='text-base font-semibold text-gray-800 border-b pb-2'>{t('visit.closeHeading')}</p>

                    <div>
                        <label className='block font-medium text-gray-700 mb-1'>{t('visit.diagnosisSummary')}</label>
                        <textarea
                            rows='3'
                            value={diagnosisSummary}
                            onChange={(e) => setDiagnosisSummary(e.target.value)}
                            placeholder={t('visit.diagnosisPh')}
                            className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                        />
                    </div>

                    <div>
                        <label className='block font-medium text-gray-700 mb-1'>{t('visit.doctorNotes')}</label>
                        <textarea
                            rows='3'
                            value={doctorNotes}
                            onChange={(e) => setDoctorNotes(e.target.value)}
                            placeholder={t('visit.doctorNotesPh')}
                            className='w-full border rounded p-2 focus:outline-none focus:border-primary'
                        />
                    </div>

                    <div className='pt-2'>
                        <button
                            type='submit'
                            disabled={submittingClose || visitData.status === 'closed'}
                            className='bg-green-600 text-white px-8 py-2.5 rounded-lg text-xs font-semibold hover:bg-green-700 transition-all disabled:opacity-60 cursor-pointer'
                        >
                            {submittingClose ? t('visit.closing') : visitData.status === 'closed' ? t('visit.alreadyClosed') : t('visit.closeBtn')}
                        </button>
                    </div>
                </form>
            )}
        </div>
    )
}

export default DoctorVisitDetails
