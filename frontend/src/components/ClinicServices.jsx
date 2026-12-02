import React from 'react'
import { FiUser, FiClipboard, FiCalendar } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'

const ClinicServices = () => {
    const { t } = useTranslation()
    const services = [
        { icon: FiUser, title: t('home.services.s1title'), description: t('home.services.s1desc') },
        { icon: FiClipboard, title: t('home.services.s2title'), description: t('home.services.s2desc') },
        { icon: FiCalendar, title: t('home.services.s3title'), description: t('home.services.s3desc') },
    ]

    return (
        <div className='my-16 text-[#262626] md:mx-10 space-y-6'>
            <div className='text-center space-y-2'>
                <h2 className='text-3xl font-medium'>{t('home.services.heading')}</h2>
                <p className='sm:w-1/2 mx-auto text-center text-sm text-gray-600'>
                    {t('home.services.subheading')}
                </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-3 gap-6 pt-4'>
                {services.map((service, index) => {
                    const IconComponent = service.icon
                    return (
                        <div
                            key={index}
                            className='bg-white border border-[#C9D8FF] rounded-xl p-6 shadow-sm hover:shadow-md transition-all space-y-3 flex flex-col items-start'
                        >
                            <div className='w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-primary'>
                                <IconComponent className='w-6 h-6' />
                            </div>
                            <h3 className='text-lg font-bold text-gray-800'>{service.title}</h3>
                            <p className='text-xs text-gray-600 leading-relaxed'>{service.description}</p>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default ClinicServices
