import axiosInstance from '@/lib/axiosInstance'

export interface ServiceHealth {
  service: string
  status: 'UP' | 'DOWN' | 'UNREACHABLE' | 'NO_INSTANCES' | string
  instances: number
}

export interface SystemHealthResponse {
  overall: 'UP' | 'DEGRADED' | 'DOWN'
  checkedAt: string
  services: ServiceHealth[]
}

export const systemApi = {
  health: () =>
    axiosInstance.get<SystemHealthResponse>('/system/health').then((r) => r.data),
}
