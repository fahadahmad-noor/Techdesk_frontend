import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { getPortalPath } from '@/lib/jwt'
import type { ReactNode } from 'react'

interface RoleBasedRouteProps {
  children: ReactNode
  allowedRoles: string[]
}

export function RoleBasedRoute({ children, allowedRoles }: RoleBasedRouteProps) {
  const { user } = useAuth()

  if (!user) return <Navigate to="/login" replace />

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getPortalPath(user.role)} replace />
  }

  return <>{children}</>
}
