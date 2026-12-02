import React, { useContext, useState } from 'react'
import { assets } from '../../assets/admin/assets'
import { toast } from 'react-toastify'
import axios from 'axios'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { SPECIALITIES } from '../../constants/specialities'
import { useTranslation } from 'react-i18next'
import { dbLabel } from '../../i18n/helpers'
import { toastApiError, translateApiMessage } from '../../utils/apiError'
import ImageCropper from '../../components/ImageCropper'

const AddDoctor = () => {

    const [docImg, setDocImg] = useState(false)
    const [cropFile, setCropFile] = useState(null)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [experience, setExperience] = useState('1 Year')
    const [fees, setFees] = useState('')
    const [about, setAbout] = useState('')
    const [speciality, setSpeciality] = useState('')
    const [degree, setDegree] = useState('')
    const [address1, setAddress1] = useState('')
    const [address2, setAddress2] = useState('')

    const { backendUrl, currency: clinicCurrency } = useContext(AppContext)
    const [docCurrency, setDocCurrency] = useState('')
    const { t } = useTranslation()
    const { aToken } = useContext(AdminContext)

    const onSubmitHandler = async (event) => {
        event.preventDefault()

        try {

            if (!docImg) {
                return toast.error(t('addDoctor.noImage'))
            }

            const formData = new FormData();

            formData.append('image', docImg)
            formData.append('name', name)
            formData.append('email', email)
            formData.append('password', password)
            formData.append('experience', experience)
            formData.append('fees', Number(fees))
            formData.append('currency', (docCurrency || clinicCurrency || 'EGP').trim())
            formData.append('about', about)
            formData.append('speciality', speciality)
            formData.append('degree', degree)
            formData.append('address', JSON.stringify({ line1: address1, line2: address2 }))

            const { data } = await axios.post(backendUrl + '/api/admin/add-doctor', formData, { headers: { aToken } })
            if (data.success) {
                toast.success(data.message)
                setDocImg(false)
                setName('')
                setPassword('')
                setEmail('')
                setAddress1('')
                setAddress2('')
                setDegree('')
                setAbout('')
                setFees('')
            } else {
                toast.error(translateApiMessage(data.message))
            }

        } catch (error) {
            toastApiError(error)
            console.log(error)
        }

    }

    return (
        <form onSubmit={onSubmitHandler} className='m-5 w-full'>

            <p className='mb-3 text-lg font-medium'>{t('addDoctor.heading')}</p>

            <div className='bg-white px-8 py-8 border rounded w-full max-w-4xl max-h-[80vh] overflow-y-scroll'>
                <div className='flex items-center gap-4 mb-8 text-gray-500'>
                    <label htmlFor="doc-img">
                        <img className='w-16 h-16 object-cover bg-gray-100 rounded-full cursor-pointer' src={docImg ? URL.createObjectURL(docImg) : assets.upload_area} alt="" />
                    </label>
                    <input onChange={(e) => { const f = e.target.files[0]; if (f) setCropFile(f); e.target.value = '' }} type="file" accept="image/*" name="" id="doc-img" hidden />
                    <p>{t('addDoctor.upload1')} <br /> {t('addDoctor.upload2')}</p>
                </div>

                <div className='flex flex-col lg:flex-row items-start gap-10 text-gray-600'>

                    <div className='w-full lg:flex-1 flex flex-col gap-4'>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.name')}</p>
                            <input onChange={e => setName(e.target.value)} value={name} className='border rounded px-3 py-2' type="text" placeholder={t('addDoctor.namePh')} required />
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.email')}</p>
                            <input onChange={e => setEmail(e.target.value)} value={email} className='border rounded px-3 py-2' type="email" placeholder={t('addDoctor.emailPh')} required />
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.password')}</p>
                            <input onChange={e => setPassword(e.target.value)} value={password} className='border rounded px-3 py-2' type="password" placeholder={t('addDoctor.passwordPh')} required />
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.experience')}</p>
                            <select onChange={e => setExperience(e.target.value)} value={experience} className='border rounded px-2 py-2' >
                                <option value="1 Year">{t('addDoctor.year1')}</option>
                                <option value="2 Year">{t('addDoctor.years',{n:2})}</option>
                                <option value="3 Year">{t('addDoctor.years',{n:3})}</option>
                                <option value="4 Year">{t('addDoctor.years',{n:4})}</option>
                                <option value="5 Year">{t('addDoctor.years',{n:5})}</option>
                                <option value="6 Year">{t('addDoctor.years',{n:6})}</option>
                                <option value="8 Year">{t('addDoctor.years',{n:8})}</option>
                                <option value="9 Year">{t('addDoctor.years',{n:9})}</option>
                                <option value="10 Year">{t('addDoctor.years',{n:10})}</option>
                            </select>
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.fees')}</p>
                            <input onChange={e => setFees(e.target.value)} value={fees} className='border rounded px-3 py-2' type="number" placeholder={t('addDoctor.feesPh')} required />
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('settings.currencyLabel')}</p>
                            <input onChange={e => setDocCurrency(e.target.value)} value={docCurrency} maxLength={12} className='border rounded px-3 py-2' type="text" placeholder={clinicCurrency || 'EGP'} />
                        </div>

                    </div>

                    <div className='w-full lg:flex-1 flex flex-col gap-4'>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.speciality')}</p>
                            <select onChange={e => setSpeciality(e.target.value)} value={speciality} className='border rounded px-2 py-2' required>
                                <option value="">{t('addDoctor.selectSpeciality')}</option>
                                {SPECIALITIES.map((item) => (
                                    <option key={item} value={item}>{dbLabel(t, item)}</option>
                                ))}
                            </select>
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.degree')}</p>
                            <input onChange={e => setDegree(e.target.value)} value={degree} className='border rounded px-3 py-2' type="text" placeholder={t('addDoctor.degreePh')} required />
                        </div>

                        <div className='flex-1 flex flex-col gap-1'>
                            <p>{t('addDoctor.address')}</p>
                            <input onChange={e => setAddress1(e.target.value)} value={address1} className='border rounded px-3 py-2' type="text" placeholder={t('addDoctor.address1Ph')} required />
                            <input onChange={e => setAddress2(e.target.value)} value={address2} className='border rounded px-3 py-2' type="text" placeholder={t('addDoctor.address2Ph')} required />
                        </div>

                    </div>

                </div>

                <div>
                    <p className='mt-4 mb-2'>{t('addDoctor.about')}</p>
                    <textarea onChange={e => setAbout(e.target.value)} value={about} className='w-full px-4 pt-2 border rounded' rows={5} placeholder={t('addDoctor.aboutPh')}></textarea>
                </div>

                <button type='submit' className='bg-primary px-10 py-3 mt-4 text-white rounded-full cursor-pointer'>{t('addDoctor.submit')}</button>

            </div>

        {cropFile && <ImageCropper file={cropFile} onCancel={() => setCropFile(null)} onApply={(f) => { setDocImg(f); setCropFile(null) }} />}
        </form>
    )
}

export default AddDoctor