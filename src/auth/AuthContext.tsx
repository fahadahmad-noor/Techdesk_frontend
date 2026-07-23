import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { decodeToken, getPortalPath, isTokenExpired } from '@/lib/jwt'
import { authApi } from '@/api/authApi'
import type { CurrentUser } from '@/types/auth'

interface AuthContextValue {
  user: CurrentUser | null
  accessToken: string | null
  isAuthenticated: boolean
  login: (email: string, password: string, tenantIdentifier: string) => Promise<import('@/types/auth').AuthResponse>
  setAuthFromResponse: (res: import('@/types/auth').AuthResponse) => void
  logout: () => Promise<void>
  portalPath: string
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(
    () => localStorage.getItem('accessToken')
  )
  const [user, setUser] = useState<CurrentUser | null>(() => {
    const token = localStorage.getItem('accessToken')
    if (!token || isTokenExpired(token)) return null
    const payload = decodeToken(token)
    if (!payload) return null
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      tenantId: payload.tenantId,
      tenantSchema: payload.tenantSchema,
    }
  })

  useEffect(() => {
    if (accessToken && isTokenExpired(accessToken)) {
      setAccessToken(null)
      setUser(null)
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    }
  }, [accessToken])

  const setAuthFromResponse = useCallback((res: import('@/types/auth').AuthResponse) => {
    localStorage.setItem('accessToken', res.accessToken)
    localStorage.setItem('refreshToken', res.refreshToken)
    setAccessToken(res.accessToken)
    const payload = decodeToken(res.accessToken)
    if (payload) {
      setUser({
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
        tenantId: payload.tenantId,
        tenantSchema: payload.tenantSchema,
      })
    }
  }, [])

  const login = useCallback(async (email: string, password: string, tenantIdentifier: string) => {
    const res = await authApi.login({ email, password, tenantIdentifier })
    if (!res.mustChangePassword) {
      setAuthFromResponse(res)
    }
    return res
  }, [setAuthFromResponse])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // best-effort
    } finally {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      setAccessToken(null)
      setUser(null)
    }
  }, [])

  const portalPath = user ? getPortalPath(user.role) : '/login'

  return (
    <AuthContext.Provider
      value={{ user, accessToken, isAuthenticated: !!user, login, setAuthFromResponse, logout, portalPath }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
