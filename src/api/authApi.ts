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

  logout: () =>
    axiosInstance.post('/auth/logout').then((r) => r.data),

  refreshToken: (refreshToken: string) =>
    axiosInstance.post<AuthResponse>('/auth/refresh-token', { refreshToken }).then((r) => r.data),

  forgotPassword: (data: { email: string; tenantIdentifier: string }) =>
    axiosInstance.post(
      '/auth/forgot-password',
      { email: data.email },
      data.tenantIdentifier ? { headers: { 'X-Tenant-ID': data.tenantIdentifier } } : undefined
    ).then((r) => r.data),

  resetPassword: (data: { token: string; newPassword: string }) =>
    axiosInstance.post('/auth/reset-password', data).then((r) => r.data),

  changeTempPassword: (data: { email: string; currentPassword: string; newPassword: string; tenantIdentifier?: string }) =>
    axiosInstance
      .post<AuthResponse>(
        '/auth/change-temp-password',
        data,
        data.tenantIdentifier ? { headers: { 'X-Tenant-ID': data.tenantIdentifier } } : undefined
      )
      .then((r) => r.data),
}
