import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { GadgetRequest, CreateGadgetRequestBody, ReviewGadgetRequestBody } from '@/types/gadget'

interface GadgetListParams {
  page?: number
  size?: number
  status?: string
}

export const gadgetApi = {
  list: (params?: GadgetListParams) =>
    axiosInstance.get<Page<GadgetRequest>>('/gadget-requests', { params }).then((r) => r.data),

  myRequests: (params?: GadgetListParams) =>
    axiosInstance.get<Page<GadgetRequest>>('/gadget-requests/my', { params }).then((r) => r.data),

  pendingApprovals: (params?: GadgetListParams) =>
    axiosInstance.get<Page<GadgetRequest>>('/gadget-requests/pending-approval', { params }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<GadgetRequest>(`/gadget-requests/${id}`).then((r) => r.data),

  create: (data: CreateGadgetRequestBody) =>
    axiosInstance.post<GadgetRequest>('/gadget-requests', data).then((r) => r.data),

  review: (id: string, data: ReviewGadgetRequestBody) =>
    axiosInstance.patch<GadgetRequest>(`/gadget-requests/${id}/review`, data).then((r) => r.data),
}
