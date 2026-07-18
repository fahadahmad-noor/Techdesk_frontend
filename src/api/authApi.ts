import axiosInstance from '@/lib/axiosInstance'
import type { LoginRequest, AuthResponse } from '@/types/auth'

export const authApi = {
  login: (data: LoginRequest) =>
    axiosInstance.post<AuthResponse>('/auth/login', data).then((r) => r.data),

  logout: () =>
    axiosInstance.post('/auth/logout').then((r) => r.data),

  refreshToken: (refreshToken: string) =>
    axiosInstance.post<AuthResponse>('/auth/refresh-token', { refreshToken }).then((r) => r.data),
}
