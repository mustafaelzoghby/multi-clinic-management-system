import React from 'react'
import Header from '../components/Header'
import TopDoctors from '../components/TopDoctors'
import ClinicBranches from '../components/ClinicBranches'
import ClinicServices from '../components/ClinicServices'
import Banner from '../components/Banner'

const Home = () => {
  return (
    <div>
      {/* 1. Hero Section */}
      <Header />

      {/* 2. Doctor Section */}
      <TopDoctors />

      {/* 3. Branches Section */}
      <ClinicBranches />

      {/* 4. Services Section */}
      <ClinicServices />

      {/* 5. Banner CTA */}
      <Banner />
    </div>
  )
}

export default Home