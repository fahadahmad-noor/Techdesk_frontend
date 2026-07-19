export type GadgetRequestStatus =
  | 'REQUESTED'
  | 'PENDING_MANAGER_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'IN_PROCUREMENT'
  | 'READY_FOR_PICKUP'
  | 'ASSIGNED'
  | 'CANCELLED'

export type GadgetType = 'LAPTOP' | 'MONITOR' | 'KEYBOARD' | 'MOUSE' | 'HEADSET' | 'OTHER'

export interface GadgetRequest {
  id: string
  employeeId: string
  gadgetType: string
  status: GadgetRequestStatus
  reason: string
  approvedBy: string | null
  rejectionReason: string | null
  assetId: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateGadgetRequestBody {
  gadgetType: string
  reason: string
}

export interface RejectGadgetRequestBody {
  reason: string
}
