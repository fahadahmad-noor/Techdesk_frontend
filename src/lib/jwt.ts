import { jwtDecode } from 'jwt-decode'

// Mirrors the claims JwtUtil.generateAccessToken actually puts in the token
// (Techdesk_backend/services/auth-service/.../util/JwtUtil.java) — the user id is the JWT's
// registered `sub` claim, not a separate `userId` claim, and there is no `tenantSchema` claim
// distinct from `tenantId` (tenantId IS the tenant's schema name).
interface JwtPayload {
  sub: string
  email: string
  role: string
  tenantId: string
  exp: number
  iat: number
}

export function decodeToken(token: string): JwtPayload | null {
  try {
    return jwtDecode<JwtPayload>(token)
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
  return decodeToken(token)?.sub ?? null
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
