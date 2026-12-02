import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { assets } from '../assets/assets'

const Footer = () => {
  const year = new Date().getFullYear()
  const { t } = useTranslation()

  return (
    <div className='md:mx-10'>
      <div className='flex flex-col sm:grid grid-cols-[3fr_1fr_1fr] gap-14 my-10  mt-40 text-sm'>

        <div>
          <img className='mb-5 w-40' src={assets.clinovaLogo} alt="Clinova" />
          <p className='w-full md:w-2/3 text-gray-600 leading-6'>
            {t('footer.tagline')}
          </p>
        </div>

        <div>
          <p className='text-xl font-medium mb-5'>{t('footer.company')}</p>
          <ul className='flex flex-col gap-2 text-gray-600'>
            <li><Link to='/' className='hover:text-primary'>{t('nav.home')}</Link></li>
            <li><Link to='/our-doctor' className='hover:text-primary'>{t('nav.doctors')}</Link></li>
            <li><Link to='/book-appointment-request' className='hover:text-primary'>{t('nav.request')}</Link></li>
            <li><Link to='/about' className='hover:text-primary'>{t('nav.about')}</Link></li>
            <li><Link to='/contact' className='hover:text-primary'>{t('nav.contact')}</Link></li>
            <li><Link to='/for-doctors' className='hover:text-primary'>{t('footer.forDoctors')}</Link></li>
          </ul>
        </div>

        <div>
          <p className='text-xl font-medium mb-5'>{t('footer.getInTouch')}</p>
          <ul className='flex flex-col gap-2 text-gray-600'>
            <li><a href='tel:+201063636663' className='hover:text-primary' dir='ltr'>01063636663</a></li>
            <li><a href='tel:+201093421310' className='hover:text-primary' dir='ltr'>+20 109 342 1310</a></li>
            <li><a href='mailto:mustafaelzoghby7@gmail.com' className='hover:text-primary'>mustafaelzoghby7@gmail.com</a></li>
            <li><Link to='/contact' className='hover:text-primary'>{t('footer.branchInfo')}</Link></li>
          </ul>
        </div>

      </div>

      <div>
        <hr />
        <p className="py-5 text-sm text-center">
          {t('footer.copyright', { year })}
        </p>
      </div>

    </div>
  )
}

export default Footer
