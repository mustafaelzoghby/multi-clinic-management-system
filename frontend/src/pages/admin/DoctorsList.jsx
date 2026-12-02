import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext'
import { useTranslation } from 'react-i18next'
import { dbLabel } from '../../i18n/helpers'
import ImageCropper from '../../components/ImageCropper'
import { toastApiError, translateApiMessage } from '../../utils/apiError'
import { FiEye, FiEyeOff, FiTrash2 } from 'react-icons/fi'

const DoctorsList = () => {

    const { doctors, changeAvailability, aToken, getAllDoctors } = useContext(AdminContext)
    const { t } = useTranslation()
    const backendUrl = import.meta.env.VITE_BACKEND_URL || ''
    const [photoDoc, setPhotoDoc] = useState(null) // { id, file }
    const [busy, setBusy] = useState(false)
    const [delDoc, setDelDoc] = useState(null) // { id, name, info } info = null while loading

    const toggleHidden = async (item) => {
        try {
            const { data } = await axios.post(backendUrl + '/api/admin/doctor-hidden', { docId: item._id, hidden: !item.hidden }, { headers: { aToken } })
            if (data.success) {
                toast.success(t(item.hidden ? 'doctorsList.shownDone' : 'doctorsList.hiddenDone'))
                getAllDoctors()
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            toastApiError(error)
        }
    }

    const askDelete = async (item) => {
        setDelDoc({ id: item._id, name: item.name, info: null })
        try {
            const { data } = await axios.get(backendUrl + '/api/admin/doctor-delete-info', { params: { docId: item._id }, headers: { aToken } })
            if (data.success) {
                setDelDoc({ id: item._id, name: item.name, info: data })
            } else {
                setDelDoc(null)
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            setDelDoc(null)
            toastApiError(error)
        }
    }

    const confirmDelete = async () => {
        const id = delDoc.id
        try {
            setBusy(true)
            const { data } = await axios.post(backendUrl + '/api/admin/delete-doctor', { docId: id }, { headers: { aToken } })
            if (data.success) {
                toast.success(t('doctorsList.deleted'))
                setDelDoc(null)
                getAllDoctors()
            } else {
                toast.error(translateApiMessage(data.message))
            }
        } catch (error) {
            toastApiError(error)
        } finally {
            setBusy(false)
        }
    }

    const savePhoto = async (file) => {
        const docId = photoDoc.id
        setPhotoDoc(null)
        try {
            setBusy(true)
            const formData = new FormData()
            formData.append('docId', docId)
            formData.append('image', file)
            const { data } = await axios.post(backendUrl + '/api/admin/doctor-photo', formData, { headers: { aToken } })
            if (data.success) {
                toast.success(t('doctorsList.photoUpdated'))
                getAllDoctors()
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toastApiError(error)
        } finally {
            setBusy(false)
        }
    }

    useEffect(() => {
        if (aToken) {
            getAllDoctors()
        }
    }, [aToken])

    return (
        <div className='m-5 max-h-[90vh] overflow-y-scroll'>
            <h1 className='text-lg font-medium'>{t('doctorsList.heading')}</h1>
            <div className='w-full flex flex-wrap gap-4 pt-5 gap-y-6'>
                {doctors.map((item, index) => (
                    <div className={'border border-[#C9D8FF] rounded-xl max-w-56 overflow-hidden cursor-pointer group bg-white' + (item.hidden ? ' opacity-60' : '')} key={index}>
                        <img className='bg-[#EAEFFF] group-hover:bg-primary transition-all duration-500' src={item.image} alt="" />
                        <div className='p-4'>
                            <p className='text-[#262626] text-lg font-medium'>{item.name}</p>
                            <p className='text-[#5C5C5C] text-sm'>{dbLabel(t, item.speciality)}</p>
                            <label className='mt-1 block text-xs text-primary underline cursor-pointer'>
                                {t('doctorsList.changePhoto')}
                                <input type='file' accept='image/*' hidden disabled={busy} onChange={(e) => { const f = e.target.files[0]; if (f) setPhotoDoc({ id: item._id, file: f }); e.target.value = '' }} />
                            </label>
                            <div className='mt-2 flex items-center gap-1 text-sm'>
                                <input onChange={() => changeAvailability(item._id)} type="checkbox" checked={item.available} />
                                <p>{t('common.available')}</p>
                            </div>
                            {item.hidden && <p data-testid='hidden-badge' className='mt-2 text-xs font-medium text-[#5C5C5C]'>{t('doctorsList.hiddenBadge')}</p>}
                            <div className='mt-3 flex items-center gap-2'>
                                <button type='button' data-testid='toggle-hidden' onClick={() => toggleHidden(item)} className='flex items-center gap-1 px-3 py-1 text-xs border border-[#C9D8FF] rounded-full cursor-pointer hover:bg-primary hover:text-white transition-all'>
                                    {item.hidden ? <FiEye /> : <FiEyeOff />}
                                    {item.hidden ? t('doctorsList.show') : t('doctorsList.hide')}
                                </button>
                                <button type='button' data-testid='delete-doctor' onClick={() => askDelete(item)} className='flex items-center gap-1 px-3 py-1 text-xs border border-red-300 text-red-600 rounded-full cursor-pointer hover:bg-red-600 hover:text-white transition-all'>
                                    <FiTrash2 />
                                    {t('doctorsList.delete')}
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {delDoc && (
                <div className='fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4' role='dialog' aria-modal='true'>
                    <div className='bg-white rounded-lg shadow-xl p-5 w-full max-w-sm text-gray-700'>
                        <p className='font-medium text-base mb-2'>{t('doctorsList.deleteTitle', { name: delDoc.name })}</p>
                        {!delDoc.info && <p className='text-sm text-gray-500'>{t('doctorsList.checking')}</p>}
                        {delDoc.info && !delDoc.info.canDelete && (
                            <p data-testid='delete-blocked' className='text-sm'>{t('doctorsList.deleteBlocked', { name: delDoc.name })}</p>
                        )}
                        {delDoc.info && delDoc.info.canDelete && (
                            <div className='text-sm space-y-1'>
                                <p>{t('doctorsList.deleteBody')}</p>
                                <p data-testid='delete-upcoming'>{t('doctorsList.deleteUpcoming', { count: delDoc.info.activeAppointments })}</p>
                                <p data-testid='delete-history'>{t('doctorsList.deleteHistory', { count: delDoc.info.appointments - delDoc.info.activeAppointments })}</p>
                                <p data-testid='delete-requests'>{t('doctorsList.deleteRequests', { count: delDoc.info.requests })}</p>
                            </div>
                        )}
                        <div className='flex justify-end gap-2 mt-5'>
                            <button type='button' onClick={() => setDelDoc(null)} className='px-4 py-2 text-sm border rounded-full cursor-pointer'>{t('common.cancel')}</button>
                            {delDoc.info && delDoc.info.canDelete && (
                                <button type='button' data-testid='confirm-delete' disabled={busy} onClick={confirmDelete} className='px-5 py-2 text-sm bg-red-600 text-white rounded-full cursor-pointer disabled:opacity-60'>{t('doctorsList.deleteConfirm')}</button>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {photoDoc && <ImageCropper file={photoDoc.file} onCancel={() => setPhotoDoc(null)} onApply={savePhoto} />}
        </div>
    )
}

export default DoctorsList
