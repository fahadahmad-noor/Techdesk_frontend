// Kept in sync with asset-service's AssetResponse / Asset entity — see
// Techdesk_backend/services/asset-service/.../dto/response/AssetResponse.java.
// ASSIGNED is set only via the assign/return endpoints, never via a direct status edit.
export type AssetStatus =
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'UNDER_REPAIR'
  | 'IN_PROCUREMENT'
  | 'LOST'
  | 'DAMAGED'
  | 'RETIRED'

export interface Asset {
  id: string
  assetTag: string
  name: string
  category: string
  status: AssetStatus
  assignedTo: string | null
  purchaseDate: string | null
  warrantyExpiry: string | null
  createdAt: string
}

export interface CreateAssetRequest {
  assetTag: string
  name: string
  category: string
  purchaseDate?: string
  warrantyExpiry?: string
}

export interface UpdateAssetRequest {
  name?: string
  category?: string
  status?: AssetStatus
  purchaseDate?: string
  warrantyExpiry?: string
}

export interface AssignAssetRequest {
  employeeId: string
}

export interface AssetCategory {
  id: string
  name: string
  active: boolean
}

// Minimal user shape for the assign-asset picker, served by asset-service (not user-service).
export interface AssignableUser {
  id: string
  fullName: string
  email: string
  role: string
}

export interface CreateAssetCategoryRequest {
  name: string
}
