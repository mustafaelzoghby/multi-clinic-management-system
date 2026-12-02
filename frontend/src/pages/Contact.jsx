import React, { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { AppContext } from '../context/AppContext'
import { useTranslation } from 'react-i18next'

const Contact = () => {
  const { backendUrl } = useContext(AppContext)
  const { t } = useTranslation()
  const [branches, setBranches] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const { data } = await axios.get(backendUrl + '/api/branch/list')
        if (data.success) {
          setBranches(data.branches || [])
        }
      } catch (error) {
        console.log(error)
      } finally {
        setLoading(false)
      }
    }
    loadBranches()
  }, [backendUrl])

  const branchAddress = (branch) => {
    if (!branch.address) return ''
    if (typeof branch.address === 'object') {
      return [branch.address.line1, branch.address.line2].filter(Boolean).join(', ')
    }
    return branch.address
  }

  return (
    <div>

      <div className='text-center text-2xl pt-10 text-[#707070]'>
        <p>{t('contact.title1')} <span className='text-gray-700 font-semibold'>{t('contact.title2')}</span></p>
      </div>

      <div className='my-10 flex flex-col justify-center gap-10 mb-28 text-sm'>
        <div className='flex flex-col gap-6 max-w-3xl mx-auto w-full'>
          <p className='font-semibold text-lg text-gray-600'>{t('contact.ourBranches')}</p>

          {loading ? (
            <p className='text-gray-500'>{t('branches.loading')}</p>
          ) : branches.length === 0 ? (
            <p className='text-gray-500'>{t('contact.noBranches')}</p>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 w-full'>
              {branches.map((branch) => (
                <div key={branch._id} className='border rounded-xl p-5 text-gray-600 space-y-1'>
                  <p className='font-semibold text-gray-800'>{branch.name}</p>
                  {branchAddress(branch) && <p>{branchAddress(branch)}</p>}
                  {branch.phone && <p>{t('contact.tel', { phone: branch.phone })}</p>}
                </div>
              ))}
            </div>
          )}

          <p className='text-gray-500'>
            {t('contact.emailUs')}{' '}
            <a href='mailto:mustafaelzoghby7@gmail.com' className='text-primary hover:underline'>mustafaelzoghby7@gmail.com</a>
            {' · '}
            <a href='tel:+201063636663' className='text-primary hover:underline' dir='ltr'>01063636663</a>
            {' · '}
            <a href='tel:+201093421310' className='text-primary hover:underline' dir='ltr'>+20 109 342 1310</a>
          </p>

          <p className='text-gray-500'>
            {t('contact.howToBook')}
          </p>

          <Link
            to='/book-appointment-request'
            className='border border-black px-8 py-4 text-sm text-center hover:bg-black hover:text-white transition-all duration-500 w-fit'
          >
            {t('common.requestAppointment')}
          </Link>
        </div>
      </div>

    </div>
  )
}

export default Contact
