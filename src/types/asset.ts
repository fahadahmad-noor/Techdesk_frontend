export type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNDER_MAINTENANCE' | 'RETIRED'
export type AssetCondition = 'NEW' | 'GOOD' | 'FAIR' | 'POOR'

export interface Asset {
  id: string
  name: string
  serialNumber: string
  assetTag: string
  category: string
  status: AssetStatus
  condition?: AssetCondition
  assignedUserId?: string | null
  assignedTo?: string | null
  assignedUserName?: string | null
  purchaseDate?: string | null
  warrantyExpiryDate?: string | null
  createdAt?: string
}

export interface CreateAssetRequest {
  name: string
  serialNumber: string
  assetTag: string
  category: string
  condition?: AssetCondition
  purchaseDate?: string
  warrantyExpiryDate?: string
}

export interface AssignAssetRequest {
  userId?: string
  employeeId?: string
}
