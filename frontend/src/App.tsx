import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import type { Role } from './api/types'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { Spinner } from './components/ui'
import { AppLayout } from './layout/AppLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AvailabilityPage from './pages/admin/AvailabilityPage'
import Instruments from './pages/admin/Instruments'
import Musicians from './pages/admin/Musicians'
import Repertoire from './pages/admin/Repertoire'
import ScaleBuilder from './pages/admin/ScaleBuilder'
import Services from './pages/admin/Services'
import Songs from './pages/admin/Songs'
import MusicianDashboard from './pages/musician/MusicianDashboard'
import MyAvailability from './pages/musician/MyAvailability'
import MyProfile from './pages/musician/MyProfile'
import MyScale from './pages/musician/MyScale'
import Login from './pages/public/Login'
import Register from './pages/public/Register'
import ServiceDetailPage from './pages/ServiceDetailPage'

function home(role: Role) {
  return role === 'ADMIN' ? '/admin' : '/app'
}

function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={home(user.role)} replace />
  return <>{children}</>
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (user) return <Navigate to={home(user.role)} replace />
  return <>{children}</>
}

function RootRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  return <Navigate to={user ? home(user.role) : '/login'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/cadastro" element={<PublicOnly><Register /></PublicOnly>} />

          <Route path="/app" element={<RequireRole role="MUSICIAN"><AppLayout /></RequireRole>}>
            <Route index element={<MusicianDashboard />} />
            <Route path="disponibilidade" element={<MyAvailability />} />
            <Route path="escala" element={<MyScale />} />
            <Route path="cadastro" element={<MyProfile />} />
            <Route path="cultos/:id" element={<ServiceDetailPage />} />
          </Route>

          <Route path="/admin" element={<RequireRole role="ADMIN"><AppLayout /></RequireRole>}>
            <Route index element={<AdminDashboard />} />
            <Route path="musicos" element={<Musicians />} />
            <Route path="instrumentos" element={<Instruments />} />
            <Route path="cultos" element={<Services />} />
            <Route path="cultos/:id" element={<ServiceDetailPage admin />} />
            <Route path="disponibilidades" element={<AvailabilityPage />} />
            <Route path="escalas" element={<ScaleBuilder />} />
            <Route path="musicas" element={<Songs />} />
            <Route path="repertorios" element={<Repertoire />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" closeButton />
    </AuthProvider>
  )
}
