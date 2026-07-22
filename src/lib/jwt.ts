import { jwtDecode } from 'jwt-decode'

interface RawJwtPayload {
  sub: string
  userId?: string
  email?: string
  role: string
  tenantId: string
  tenantSchema?: string
  exp: number
  iat: number
}

export interface JwtPayload {
  sub: string
  userId: string
  email: string
  role: string
  tenantId: string
  tenantSchema: string
  exp: number
  iat: number
}

export function decodeToken(token: string): JwtPayload | null {
  try {
    const raw = jwtDecode<RawJwtPayload>(token)
    return {
      ...raw,
      // Super Admin tokens use `sub` as the user id and omit email
      userId: raw.userId ?? raw.sub,
      email: raw.email ?? '',
      tenantSchema: raw.tenantSchema ?? raw.tenantId,
    }
  } catch {
    return null
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeToken(token)
  if (!payload) return true
  return Date.now() >= payload.exp * 1000
}

export function getRole(token: string): string | null {
  return decodeToken(token)?.role ?? null
}

export function getUserId(token: string): string | null {
  return decodeToken(token)?.userId ?? null
}

export function getPortalPath(role: string): string {
  switch (role) {
    case 'EMPLOYEE': return '/employee'
    case 'IT_STAFF': return '/it-staff'
    case 'IT_MANAGER': return '/it-manager'
    case 'COMPANY_ADMIN': return '/it-manager'
    case 'SUPER_ADMIN': return '/super-admin'
    default: return '/login'
  }
}
