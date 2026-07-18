import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { Asset, CreateAssetRequest, AssignAssetRequest } from '@/types/asset'

interface AssetListParams {
  page?: number
  size?: number
  status?: string
  category?: string
  search?: string
}

export const assetApi = {
  list: (params?: AssetListParams) =>
    axiosInstance.get<Page<Asset>>('/assets', { params }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<Asset>(`/assets/${id}`).then((r) => r.data),

  create: (data: CreateAssetRequest) =>
    axiosInstance.post<Asset>('/assets', data).then((r) => r.data),

  assign: (id: string, data: AssignAssetRequest) =>
    axiosInstance.patch<Asset>(`/assets/${id}/assign`, data).then((r) => r.data),

  unassign: (id: string) =>
    axiosInstance.patch<Asset>(`/assets/${id}/unassign`).then((r) => r.data),
}
