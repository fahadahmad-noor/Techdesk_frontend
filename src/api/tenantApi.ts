import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { Tenant, TenantSummary, TenantStatus, CreateTenantRequest } from '@/types/tenant'

interface TenantListParams {
  status?: TenantStatus
  page?: number
  size?: number
}

export const tenantApi = {
  list: (params?: TenantListParams) =>
    axiosInstance.get<Page<TenantSummary>>('/tenants', { params }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<TenantSummary>(`/tenants/${id}`).then((r) => r.data),

  create: (data: CreateTenantRequest) =>
    axiosInstance.post<Tenant>('/tenants', data).then((r) => r.data),

  updateStatus: (id: string, status: TenantStatus) =>
    axiosInstance.patch<TenantSummary>(`/tenants/${id}/status`, { status }).then((r) => r.data),
}
