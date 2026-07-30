import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { GadgetRequest, CreateGadgetRequestBody, RejectGadgetRequestBody } from '@/types/gadget'

interface GadgetListParams {
  page?: number
  size?: number
  status?: string
}

export const gadgetApi = {
  list: (params?: GadgetListParams) =>
    axiosInstance.get<Page<GadgetRequest>>('/gadget-requests', { params }).then((r) => r.data),

  // The backend list endpoint is role-scoped: employees automatically get only
  // their own requests, so "my requests" is just the plain list for them.
  myRequests: (params?: GadgetListParams) =>
    axiosInstance.get<Page<GadgetRequest>>('/gadget-requests', { params }).then((r) => r.data),

  pendingApprovals: (params?: GadgetListParams) =>
    axiosInstance
      .get<Page<GadgetRequest>>('/gadget-requests', {
        params: { ...params, status: 'PENDING_MANAGER_APPROVAL' },
      })
      .then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<GadgetRequest>(`/gadget-requests/${id}`).then((r) => r.data),

  create: (data: CreateGadgetRequestBody) =>
    axiosInstance.post<GadgetRequest>('/gadget-requests', data).then((r) => r.data),

  approve: (id: string) =>
    axiosInstance.patch<GadgetRequest>(`/gadget-requests/${id}/approve`).then((r) => r.data),

  reject: (id: string, data: RejectGadgetRequestBody) =>
    axiosInstance.patch<GadgetRequest>(`/gadget-requests/${id}/reject`, data).then((r) => r.data),

  assign: (id: string) =>
    axiosInstance.patch<GadgetRequest>(`/gadget-requests/${id}/assign`).then((r) => r.data),

  cancel: (id: string) =>
    axiosInstance.patch<GadgetRequest>(`/gadget-requests/${id}/cancel`).then((r) => r.data),

  // Re-checks asset availability for a request stuck in IN_PROCUREMENT — was previously only
  // reachable via the scheduled backend sweep, with no manual UI trigger.
  retryProcurement: (id: string) =>
    axiosInstance.patch<GadgetRequest>(`/gadget-requests/${id}/retry-procurement`).then((r) => r.data),
}
