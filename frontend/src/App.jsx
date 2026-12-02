import React, { useContext } from 'react'
import { Routes, Route } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { useTheme } from './utils/theme'

// Patient Layout & Components
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Doctors from './pages/Doctors'
import Login from './pages/Login'
import About from './pages/About'
import Contact from './pages/Contact'
import Appointment from './pages/Appointment'
import MyAppointments from './pages/MyAppointments'
import MyProfile from './pages/MyProfile'
import Verify from './pages/Verify'
import BookAppointmentRequest from './pages/BookAppointmentRequest'
import MyAppointmentRequests from './pages/MyAppointmentRequests'
import MyMedicalProfile from './pages/MyMedicalProfile'
import MyPrescriptions from './pages/MyPrescriptions'
import MyFollowUps from './pages/MyFollowUps'

// Staff Pages
import StaffLogin from './pages/staff/StaffLogin'
import StaffDashboard from './pages/staff/StaffDashboard'
import ConfirmedAppointments from './pages/staff/ConfirmedAppointments'
import StaffPayments from './pages/staff/StaffPayments'

// Admin / Doctor Layout, Contexts & Pages
import AdminNavbar from './components/admin/AdminNavbar'
import Sidebar from './components/admin/Sidebar'
import { AdminContext } from './context/AdminContext'
import { DoctorContext } from './context/DoctorContext'

import AdminLogin from './pages/admin/AdminLogin'
import Dashboard from './pages/admin/Dashboard'
import AllAppointments from './pages/admin/AllAppointments'
import AddDoctor from './pages/admin/AddDoctor'
import AddReceptionist from './pages/admin/AddReceptionist'
import Settings from './pages/admin/Settings'
import DoctorsList from './pages/admin/DoctorsList'
import DoctorAppointments from './pages/admin/DoctorAppointments'
import DoctorDashboard from './pages/admin/DoctorDashboard'
import DoctorProfile from './pages/admin/DoctorProfile'
import DoctorOpenVisits from './pages/admin/DoctorOpenVisits'
import DoctorVisitDetails from './pages/admin/DoctorVisitDetails'
import ForDoctors from './pages/ForDoctors'
import PrescriptionPrint from './pages/PrescriptionPrint'

// Layout wrapper that adds Navbar + Footer for patient-facing pages
const PatientLayout = ({ children }) => (
  <div className='mx-4 sm:mx-[10%]'>
    <Navbar />
    {children}
    <Footer />
  </div>
)

// Layout wrapper for Admin and Doctor pages
const AdminLayout = ({ children }) => {
  const { aToken } = useContext(AdminContext)
  const { dToken } = useContext(DoctorContext)

  if (!aToken && !dToken) {
    return <AdminLogin />
  }

  return (
    <div className='bg-[#F8F9FD] min-h-screen'>
      <AdminNavbar />
      <div className='flex items-start'>
        <Sidebar />
        <div className='flex-1'>
          {children}
        </div>
      </div>
    </div>
  )
}

const App = () => {
  const [theme] = useTheme()
  return (
    <>
      <ToastContainer theme={theme} />
      <Routes>
        {/* ── Staff routes — standalone UI ── */}
        <Route path='/staff/login' element={<StaffLogin />} />
        <Route path='/staff/dashboard' element={<StaffDashboard />} />
        <Route path='/staff/confirmed-appointments' element={<ConfirmedAppointments />} />
        <Route path='/staff/payments' element={<StaffPayments />} />

        {/* ── Printable prescription (doctor or patient) — standalone page ── */}
        <Route path='/prescription/:prescriptionId' element={<PrescriptionPrint />} />

        {/* ── Admin & Doctor routes ── */}
        <Route path='/admin/login' element={<AdminLogin />} />
        <Route path='/admin-dashboard' element={<AdminLayout><Dashboard /></AdminLayout>} />
        <Route path='/all-appointments' element={<AdminLayout><AllAppointments /></AdminLayout>} />
        <Route path='/add-doctor' element={<AdminLayout><AddDoctor /></AdminLayout>} />
        <Route path='/add-receptionist' element={<AdminLayout><AddReceptionist /></AdminLayout>} />
        <Route path='/settings' element={<AdminLayout><Settings /></AdminLayout>} />
        <Route path='/doctor-list' element={<AdminLayout><DoctorsList /></AdminLayout>} />
        <Route path='/doctor-dashboard' element={<AdminLayout><DoctorDashboard /></AdminLayout>} />
        <Route path='/doctor-appointments' element={<AdminLayout><DoctorAppointments /></AdminLayout>} />
        <Route path='/doctor-open-visits' element={<AdminLayout><DoctorOpenVisits /></AdminLayout>} />
        <Route path='/doctor-visit/:visitId' element={<AdminLayout><DoctorVisitDetails /></AdminLayout>} />
        <Route path='/doctor-profile' element={<AdminLayout><DoctorProfile /></AdminLayout>} />

        {/* ── Patient-facing routes — wrapped with Navbar/Footer ── */}
        <Route path='/' element={<PatientLayout><Home /></PatientLayout>} />
        <Route path='/our-doctor' element={<PatientLayout><Doctors /></PatientLayout>} />
        <Route path='/doctors' element={<PatientLayout><Doctors /></PatientLayout>} />
        <Route path='/doctors/:speciality' element={<PatientLayout><Doctors /></PatientLayout>} />
        <Route path='/login' element={<PatientLayout><Login /></PatientLayout>} />
        <Route path='/for-doctors' element={<PatientLayout><ForDoctors /></PatientLayout>} />
        <Route path='/about' element={<PatientLayout><About /></PatientLayout>} />
        <Route path='/contact' element={<PatientLayout><Contact /></PatientLayout>} />
        <Route path='/appointment/:docId' element={<PatientLayout><Appointment /></PatientLayout>} />
        <Route path='/book-appointment-request' element={<PatientLayout><BookAppointmentRequest /></PatientLayout>} />
        <Route path='/my-appointment-requests' element={<PatientLayout><MyAppointmentRequests /></PatientLayout>} />
        <Route path='/my-appointments' element={<PatientLayout><MyAppointments /></PatientLayout>} />
        <Route path='/my-profile' element={<PatientLayout><MyProfile /></PatientLayout>} />
        <Route path='/my-medical-profile' element={<PatientLayout><MyMedicalProfile /></PatientLayout>} />
        <Route path='/my-prescriptions' element={<PatientLayout><MyPrescriptions /></PatientLayout>} />
        <Route path='/my-follow-ups' element={<PatientLayout><MyFollowUps /></PatientLayout>} />
        <Route path='/verify' element={<PatientLayout><Verify /></PatientLayout>} />
      </Routes>
    </>
  )
}

export default App