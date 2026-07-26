import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import type { ReactNode } from 'react'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Forced first-login password change: while the account still holds its provisioning-time
  // temporary password, every protected route funnels the user to /change-password. The flag
  // is set from the login response (AuthContext) and cleared only after the backend confirms
  // the change. The /change-password route is itself wrapped in ProtectedRoute, so it must be
  // allowed through here to avoid a redirect loop.
  const mustChangePassword = localStorage.getItem('mustChangePassword') === 'true'
  if (mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  return <>{children}</>
}
