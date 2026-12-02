import React, { useContext, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import { FiPrinter, FiArrowLeft } from 'react-icons/fi'
import { AppContext } from '../context/AppContext'
import { getPrescriptionLayout } from '../utils/prescriptionLayouts'

const hasValue = (v) => v !== undefined && v !== null && v !== ''

const hasSpectacleRx = (spec) =>
    !!spec && ['OD', 'OS'].some((e) => spec[e] && ['sphere', 'cylinder', 'axis'].some((k) => hasValue(spec[e][k])))

const PrescriptionPrint = () => {
    const { prescriptionId } = useParams()
    const { backendUrl } = useContext(AppContext)
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()
    const [doc, setDoc] = useState(null)
    const [state, setState] = useState('loading') // loading | ready | error | login

    // The prescription is a paper document: keep it light even when the app is in dark mode
    useEffect(() => {
        const wasDark = document.documentElement.classList.contains('dark')
        document.documentElement.classList.remove('dark')
        return () => { if (wasDark) document.documentElement.classList.add('dark') }
    }, [])

    useEffect(() => {
        const load = async () => {
            const tokens = [localStorage.getItem('dToken'), localStorage.getItem('token')].filter(Boolean)
            if (tokens.length === 0) return setState('login')
            for (const tk of tokens) {
                try {
                    const { data } = await axios.get(
                        `${backendUrl}/api/visit/prescription/${prescriptionId}/document`,
                        { headers: { token: tk, Authorization: `Bearer ${tk}` } }
                    )
                    if (data.success) {
                        setDoc(data.document)
                        return setState('ready')
                    }
                } catch (e) {
                    // try the next token (e.g. doctor token vs patient token)
                }
            }
            setState('error')
        }
        load()
    }, [backendUrl, prescriptionId])

    const fmtDate = (d) => {
        if (!d) return ''
        const x = new Date(d)
        return isNaN(x.getTime()) ? String(d) : x.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    const ageOf = (dob) => {
        const x = new Date(dob)
        if (!dob || isNaN(x.getTime())) return ''
        const now = new Date()
        let a = now.getFullYear() - x.getFullYear()
        const m = now.getMonth() - x.getMonth()
        if (m < 0 || (m === 0 && now.getDate() < x.getDate())) a--
        return a >= 0 && a < 130 ? String(a) : ''
    }

    const specialityLabel = (s) => {
        const key = `specialities.${s}`
        const v = t(key)
        return v === key ? s : v
    }

    if (state === 'loading') return <p className='p-10 text-center text-gray-500 text-sm'>{t('rx.loading')}</p>
    if (state === 'login') return <p className='p-10 text-center text-gray-600 text-sm'>{t('rx.loginNeeded')}</p>
    if (state === 'error' || !doc) return <p className='p-10 text-center text-gray-600 text-sm'>{t('rx.notFound')}</p>

    const layout = getPrescriptionLayout(doc.doctor?.speciality)
    const accent = layout.accent
    const branch = doc.branch
    const addr = branch?.address
    const addressText = addr && typeof addr === 'object' ? [addr.line1, addr.line2].filter(Boolean).join(', ') : addr || ''
    const age = ageOf(doc.patient?.dob)
    const gender = doc.patient?.gender && doc.patient.gender !== 'Not Selected' ? doc.patient.gender : ''
    const meds = (doc.medications || []).filter((m) => m.name)
    const spec = doc.spectacleRx

    const renderSection = (name) => {
        const title = 'text-xs font-bold uppercase tracking-wider mb-2'
        if (name === 'diagnosis' && doc.visit?.diagnosisSummary) {
            return (
                <section key={name}>
                    <p className={title} style={{ color: accent }}>{t('rx.diagnosis')}</p>
                    <p className='text-sm text-gray-800 whitespace-pre-line'>{doc.visit.diagnosisSummary}</p>
                </section>
            )
        }
        if (name === 'spectacle' && hasSpectacleRx(spec)) {
            const row = (label, e) => (
                <tr className='border-t'>
                    <td className='p-2 text-left font-semibold'>{label}</td>
                    <td className='p-2' dir='ltr'>{hasValue(spec?.[e]?.sphere) ? spec[e].sphere : '-'}</td>
                    <td className='p-2' dir='ltr'>{hasValue(spec?.[e]?.cylinder) ? spec[e].cylinder : '-'}</td>
                    <td className='p-2' dir='ltr'>{hasValue(spec?.[e]?.axis) ? spec[e].axis : '-'}</td>
                </tr>
            )
            return (
                <section key={name}>
                    <p className={title} style={{ color: accent }}>{t('prescriptions.spectacle')}</p>
                    <table className='w-full text-sm text-center border rounded'>
                        <thead>
                            <tr className='bg-gray-100 text-gray-700'>
                                <th className='p-2 text-left'>{t('prescriptions.eye')}</th>
                                <th className='p-2'>{t('prescriptions.sphere')}</th>
                                <th className='p-2'>{t('prescriptions.cylinder')}</th>
                                <th className='p-2'>{t('prescriptions.axis')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {row(t('prescriptions.rightEye'), 'OD')}
                            {row(t('prescriptions.leftEye'), 'OS')}
                        </tbody>
                    </table>
                </section>
            )
        }
        if (name === 'medications' && meds.length > 0) {
            return (
                <section key={name}>
                    <p className={title} style={{ color: accent }}>{t('prescriptions.medications')}</p>
                    <table className='w-full text-sm border rounded text-left'>
                        <thead>
                            <tr className='bg-gray-100 text-gray-700'>
                                <th className='p-2'>#</th>
                                <th className='p-2'>{t('prescriptions.medication')}</th>
                                <th className='p-2'>{t('prescriptions.dose')}</th>
                                <th className='p-2'>{t('prescriptions.frequency')}</th>
                                <th className='p-2'>{t('prescriptions.duration')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {meds.map((m, i) => (
                                <tr key={i} className='border-t'>
                                    <td className='p-2 text-gray-500'>{i + 1}</td>
                                    <td className='p-2 font-semibold text-gray-900'>{m.name}</td>
                                    <td className='p-2'>{m.dose || '-'}</td>
                                    <td className='p-2'>{m.frequency || '-'}</td>
                                    <td className='p-2'>{m.duration || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            )
        }
        if (name === 'instructions' && doc.instructions) {
            return (
                <section key={name}>
                    <p className={title} style={{ color: accent }}>{t('prescriptions.instructions')}</p>
                    <p className='text-sm text-gray-800 whitespace-pre-line'>{doc.instructions}</p>
                </section>
            )
        }
        return null
    }

    return (
        <div className='rx-screen bg-gray-100 min-h-screen py-6 print:py-0 print:bg-white'>
            {/* toolbar: never printed */}
            <div className='max-w-[210mm] mx-auto mb-4 flex items-center justify-between px-2 print:hidden'>
                <button onClick={() => (window.history.length > 1 ? navigate(-1) : window.close())} className='text-sm text-gray-600 flex items-center gap-1 hover:underline cursor-pointer'>
                    <FiArrowLeft /> {t('rx.back')}
                </button>
                <div className='flex items-center gap-3'>
                    <span className='text-xs text-gray-500 hidden sm:block'>{t('rx.printHint')}</span>
                    <button onClick={() => window.print()} className='bg-primary text-white text-sm px-5 py-2 rounded-lg flex items-center gap-2 cursor-pointer'>
                        <FiPrinter /> {t('rx.print')}
                    </button>
                </div>
            </div>

            {/* A4 page */}
            <div className='rx-page mx-auto bg-white shadow print:shadow-none flex flex-col' style={{ width: '210mm', minHeight: '297mm', borderTop: `10px solid ${accent}` }}>
                {/* header */}
                <header className='px-[14mm] pt-[8mm] pb-[5mm] flex items-start justify-between gap-6 border-b-2' style={{ borderColor: accent }}>
                    <div>
                        <p className='text-3xl font-bold tracking-tight' style={{ color: accent }}>Clinova</p>
                        {branch && (
                            <div className='mt-1 text-xs text-gray-600 space-y-0.5'>
                                <p className='font-semibold text-gray-800'>{branch.name}</p>
                                {addressText && <p>{addressText}</p>}
                                <p>{[branch.phone, branch.email].filter(Boolean).join('  |  ')}</p>
                            </div>
                        )}
                    </div>
                    <div className='text-end'>
                        <p className='text-xl font-bold text-gray-900'>{doc.doctor?.name}</p>
                        {doc.doctor?.degree && <p className='text-sm text-gray-700'>{doc.doctor.degree}</p>}
                        <p className='text-sm font-semibold' style={{ color: accent }}>{specialityLabel(doc.doctor?.speciality)}</p>
                        {doc.doctor?.experience && <p className='text-xs text-gray-500'>{t('rx.experience')}: <span dir='ltr'>{doc.doctor.experience}</span></p>}
                    </div>
                </header>

                {/* title + patient */}
                <div className='px-[14mm] pt-[6mm]'>
                    <div className='flex items-center gap-3 mb-4'>
                        <span className='text-3xl font-serif italic font-bold' style={{ color: accent }}>Rx</span>
                        <p className='text-lg font-semibold text-gray-800'>{t(`rx.title.${layout.key}`)}</p>
                    </div>
                    <div className='grid grid-cols-3 gap-x-6 gap-y-2 text-sm bg-gray-50 border rounded-lg p-4'>
                        <p><span className='text-gray-500'>{t('rx.patient')}: </span><span className='font-semibold'>{doc.patient?.name}</span></p>
                        <p><span className='text-gray-500'>{t('rx.patientId')}: </span>{doc.patient?.patientId}</p>
                        <p><span className='text-gray-500'>{t('rx.date')}: </span>{fmtDate(doc.prescriptionDate)}</p>
                        {age && <p><span className='text-gray-500'>{t('rx.age')}: </span>{age}</p>}
                        {gender && <p><span className='text-gray-500'>{t('rx.gender')}: </span>{gender}</p>}
                        <p><span className='text-gray-500'>{t('rx.visitNo')}: </span>{doc.visit?.visitNo}</p>
                    </div>
                </div>

                {/* body: sections depend on the specialty */}
                <main className='px-[14mm] py-[6mm] flex-1 space-y-6'>
                    {layout.sections.map(renderSection)}
                    {doc.validUntil && (
                        <p className='text-sm font-medium' style={{ color: accent }}>{t('prescriptions.validUntil', { date: fmtDate(doc.validUntil) })}</p>
                    )}
                </main>

                {/* footer */}
                <footer className='px-[14mm] pb-[8mm] pt-[4mm]'>
                    <div className='flex items-end justify-between gap-10 mb-5'>
                        <div className='w-56 h-20 border border-dashed rounded text-center text-xs text-gray-400 pt-1'>{t('rx.stamp')}</div>
                        <div className='w-64 text-center'>
                            <div className='border-b border-gray-700 h-14' />
                            <p className='text-xs text-gray-700 mt-1'>{t('rx.signature')}</p>
                            <p className='text-xs font-semibold text-gray-900'>{doc.doctor?.name}</p>
                        </div>
                    </div>
                    <div className='border-t pt-2 text-[10px] text-gray-500 flex items-center justify-between gap-4'>
                        <span>{t('rx.footer')}</span>
                        <span className='whitespace-nowrap'>{branch ? [branch.name, branch.phone].filter(Boolean).join(' | ') : 'Clinova'}</span>
                    </div>
                </footer>
            </div>
        </div>
    )
}

export default PrescriptionPrint
