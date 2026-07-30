import axiosInstance from '@/lib/axiosInstance'
import type { LoginRequest, AuthResponse } from '@/types/auth'

export const authApi = {
  // Tenant is resolved server-side from the X-Tenant-ID header (subdomain in prod,
  // explicit workspace ID in local dev). Super admins send no tenant at all.
  login: ({ email, password, tenantIdentifier }: LoginRequest) =>
    axiosInstance
      .post<AuthResponse>(
        '/auth/login',
        { email, password },
        tenantIdentifier ? { headers: { 'X-Tenant-ID': tenantIdentifier } } : undefined
      )
      .then((r) => r.data),

  // Backend requires the refresh token in the body (RefreshTokenRequest) to actually revoke
  // it server-side — previously sent no body at all, so the token stayed valid after "logout".
  logout: () =>
    axiosInstance.post('/auth/logout', { refreshToken: localStorage.getItem('refreshToken') }).then((r) => r.data),

  refreshToken: (refreshToken: string) =>
    axiosInstance.post<AuthResponse>('/auth/refresh-token', { refreshToken }).then((r) => r.data),

  // Backend route is /change-temp-password (ChangeTempPasswordRequest), not /change-password —
  // the wrong path 404'd for every forced first-login password change. tenantIdentifier is a real
  // field on that DTO so it belongs in the body, BUT the header is also required: the endpoint's
  // authenticate() runs before the body's tenantIdentifier is read, so without X-Tenant-ID the
  // tenant schema isn't resolved and the current-password check fails with 401 "Invalid credentials".
  changePassword: (data: { email: string; currentPassword: string; newPassword: string }, tenantIdentifier?: string) =>
    axiosInstance
      .post(
        '/auth/change-temp-password',
        { ...data, tenantIdentifier },
        tenantIdentifier ? { headers: { 'X-Tenant-ID': tenantIdentifier } } : undefined
      )
      .then((r) => r.data),

  // ForgotPasswordRequest only has `email` — tenantIdentifier isn't a body field there (unlike
  // change-temp-password); tenant is resolved server-side from X-Tenant-ID, same as login().
  forgotPassword: (data: { email: string; tenantIdentifier?: string }) =>
    axiosInstance
      .post(
        '/auth/forgot-password',
        { email: data.email },
        data.tenantIdentifier ? { headers: { 'X-Tenant-ID': data.tenantIdentifier } } : undefined
      )
      .then((r) => r.data),

  resetPassword: (data: { token: string; newPassword: string }) =>
    axiosInstance.post('/auth/reset-password', data).then((r) => r.data),
}
