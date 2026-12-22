import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import type { Role } from './api/types'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { BandProvider } from './auth/BandContext'
import { Spinner } from './components/ui'
import { AppLayout } from './layout/AppLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AvailabilityPage from './pages/admin/AvailabilityPage'
import BandPage from './pages/admin/BandPage'
import Instruments from './pages/admin/Instruments'
import Musicians from './pages/admin/Musicians'
import ScaleBuilder from './pages/admin/ScaleBuilder'
import Services from './pages/admin/Services'
import Songs from './pages/admin/Songs'
import MusicianDashboard from './pages/musician/MusicianDashboard'
import MyAvailability from './pages/musician/MyAvailability'
import MyProfile from './pages/musician/MyProfile'
import MyScale from './pages/musician/MyScale'
import { InviteLoggedIn } from './pages/public/InviteLoggedIn'
import Login from './pages/public/Login'
import NotFound from './pages/public/NotFound'
import Register from './pages/public/Register'
import ResetPassword from './pages/public/ResetPassword'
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

/** Convite: quem já está conectado escolhe entre ir ao painel ou sair e usar o convite. */
function InviteRoute() {
  const { user, loading, logout } = useAuth()
  if (loading) return <Spinner />
  if (user) return <InviteLoggedIn user={user} home={home(user.role)} onLogout={logout} />
  return <Register />
}

function RootRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  return <Navigate to={user ? home(user.role) : '/login'} replace />
}

function RedirectWithQuery({ to }: { to: string }) {
  const { search } = useLocation()
  return <Navigate to={to + search} replace />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <BandProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/cadastro" element={<PublicOnly><Register /></PublicOnly>} />
          <Route path="/convite/:code" element={<InviteRoute />} />
          <Route path="/redefinir-senha" element={<ResetPassword />} />

          <Route path="/app" element={<RequireRole role="MUSICIAN"><AppLayout /></RequireRole>}>
            <Route index element={<MusicianDashboard />} />
            <Route path="disponibilidade" element={<MyAvailability />} />
            <Route path="escala" element={<MyScale />} />
            <Route path="cadastro" element={<MyProfile />} />
            <Route path="cultos/:id" element={<ServiceDetailPage />} />
          </Route>

          <Route path="/admin" element={<RequireRole role="ADMIN"><AppLayout /></RequireRole>}>
            <Route index element={<AdminDashboard />} />
            <Route path="banda" element={<BandPage />} />
            <Route path="musicos" element={<Musicians />} />
            <Route path="instrumentos" element={<Instruments />} />
            <Route path="cultos" element={<Services />} />
            <Route path="cultos/:id" element={<ServiceDetailPage admin />} />
            <Route path="disponibilidades" element={<AvailabilityPage />} />
            <Route path="escalas" element={<ScaleBuilder />} />
            <Route path="musicas" element={<Songs />} />
            <Route path="repertorios" element={<RedirectWithQuery to="/admin/escalas" />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" closeButton toastOptions={{ style: { fontFamily: 'var(--font-sans)', borderRadius: '14px' } }} />
    </AuthProvider>
    </BandProvider>
    </MotionConfig>
  )
}
