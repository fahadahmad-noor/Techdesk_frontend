import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type {
  Asset,
  AssetCategory,
  AssignableUser,
  AssignAssetRequest,
  CreateAssetCategoryRequest,
  CreateAssetRequest,
  UpdateAssetRequest,
} from '@/types/asset'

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

  // Assets currently assigned to the authenticated user — backs the employee "My Assets" page.
  mine: () => axiosInstance.get<Asset[]>('/assets/mine').then((r) => r.data),

  // Active tenant users for the assign-asset picker — served by asset-service from its own users
  // mirror, so this needs only ASSET_ASSIGN (not a user-service permission).
  assignableUsers: () =>
    axiosInstance.get<AssignableUser[]>('/assets/assignable-users').then((r) => r.data),

  create: (data: CreateAssetRequest) =>
    axiosInstance.post<Asset>('/assets', data).then((r) => r.data),

  update: (id: string, data: UpdateAssetRequest) =>
    axiosInstance.patch<Asset>(`/assets/${id}`, data).then((r) => r.data),

  assign: (id: string, data: AssignAssetRequest) =>
    axiosInstance.patch<Asset>(`/assets/${id}/assign`, data).then((r) => r.data),

  // Backend route is /return, not /unassign.
  unassign: (id: string) =>
    axiosInstance.patch<Asset>(`/assets/${id}/return`).then((r) => r.data),

  remove: (id: string) => axiosInstance.delete(`/assets/${id}`),

  categories: {
    // Active categories only — what the Add Asset form's dropdown should be populated from.
    listActive: () =>
      axiosInstance.get<AssetCategory[]>('/assets/categories').then((r) => r.data),

    // Full list including deactivated categories, for the admin management screen.
    listAll: () =>
      axiosInstance.get<AssetCategory[]>('/assets/categories/all').then((r) => r.data),

    create: (data: CreateAssetCategoryRequest) =>
      axiosInstance.post<AssetCategory>('/assets/categories', data).then((r) => r.data),

    deactivate: (id: string) =>
      axiosInstance.patch(`/assets/categories/${id}/deactivate`),

    activate: (id: string) =>
      axiosInstance.patch(`/assets/categories/${id}/activate`),
  },
}
