import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toastApiError, translateApiMessage } from '../utils/apiError'

const Login = () => {

  const [state, setState] = useState('Sign Up')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const navigate = useNavigate()
  const { backendUrl, token, setToken } = useContext(AppContext)
  const { t } = useTranslation()

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    try {
      const url = state === 'Sign Up' ? '/api/user/register' : '/api/user/login'
      const payload = state === 'Sign Up' ? { name, email, password } : { email, password }
      const { data } = await axios.post(backendUrl + url, payload)

      if (data.success) {
        localStorage.setItem('token', data.token)
        setToken(data.token)
      } else {
        toast.error(translateApiMessage(data.message))
      }
    } catch (error) {
      toastApiError(error)
    }

  }

  useEffect(() => {
    if (token) {
      navigate('/')
    }
  }, [token])

  return (
    <form onSubmit={onSubmitHandler} className='min-h-[80vh] flex items-center'>
      <div className='flex flex-col gap-3 m-auto items-start p-8 min-w-[340px] sm:min-w-96 border rounded-xl text-[#5E5E5E] text-sm shadow-lg'>
        <p className='text-2xl font-semibold'>{state === 'Sign Up' ? t('login.createAccount') : t('login.login')}</p>
        <p>{state === 'Sign Up' ? t('login.pleaseSignUp') : t('login.pleaseLogin')}</p>
        {state === 'Sign Up'
          ? <div className='w-full '>
            <p>{t('login.fullName')}</p>
            <input onChange={(e) => setName(e.target.value)} value={name} className='border border-[#DADADA] rounded w-full p-2 mt-1' type="text" required />
          </div>
          : null
        }
        <div className='w-full '>
          <p>{t('login.email')}</p>
          <input onChange={(e) => setEmail(e.target.value)} value={email} className='border border-[#DADADA] rounded w-full p-2 mt-1' type="email" required />
        </div>
        <div className='w-full '>
          <p>{t('login.password')}</p>
          <input onChange={(e) => setPassword(e.target.value)} value={password} className='border border-[#DADADA] rounded w-full p-2 mt-1' type="password" required />
        </div>
        <button className='bg-primary text-white w-full py-2 my-2 rounded-md text-base'>{state === 'Sign Up' ? t('login.createAccountBtn') : t('login.loginBtn')}</button>
        {state === 'Sign Up'
          ? <p>{t('login.haveAccount')} <span onClick={() => setState('Login')} className='text-primary underline cursor-pointer'>{t('login.loginHere')}</span></p>
          : <p>{t('login.noAccount')} <span onClick={() => setState('Sign Up')} className='text-primary underline cursor-pointer'>{t('login.clickHere')}</span></p>
        }
      </div>
    </form>
  )
}

export default Login