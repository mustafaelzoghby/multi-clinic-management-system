import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './i18n'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import AppContextProvider from './context/AppContext.jsx'
import AdminContextProvider from './context/AdminContext.jsx'
import DoctorContextProvider from './context/DoctorContext.jsx'
import axios from 'axios'
import i18n from './i18n'
import { toast } from 'react-toastify'

// When the server says the login token is invalid or expired (401), clear it and
// send the user to the right login page instead of leaving a half-empty screen.
let sessionExpiredHandled = false
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const h = error.config?.headers || {}
    if (status === 401 && !url.includes('/login') && !sessionExpiredHandled) {
      let key = null
      let target = null
      if (h.dToken) { key = 'dToken'; target = '/admin/login' }
      else if (h.aToken) { key = 'aToken'; target = '/admin/login' }
      else if (h.token) { key = 'token'; target = '/login' }
      if (key && localStorage.getItem(key)) {
        sessionExpiredHandled = true
        localStorage.removeItem(key)
        toast.error(i18n.t('common.sessionExpired'))
        setTimeout(() => { window.location.assign(target) }, 1500)
      }
    }
    return Promise.reject(error)
  },
)

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AdminContextProvider>
      <DoctorContextProvider>
        <AppContextProvider>
          <App />
        </AppContextProvider>
      </DoctorContextProvider>
    </AdminContextProvider>
  </BrowserRouter>,
)
