import { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import AdminDashboard from './pages/AdminDashboard'
import VacancyForm from './pages/VacancyForm'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function VacancyFormRoute() {
  const { slug } = useParams()
  return <VacancyForm key={slug} />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<AdminDashboard />} />
          <Route path="/admin" element={<Navigate to="/" replace />} />
          <Route path="/v/:slug" element={<VacancyFormRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  )
}
