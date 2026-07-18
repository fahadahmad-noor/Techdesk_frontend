export type GadgetRequestStatus =
  | 'PENDING_IT_REVIEW'
  | 'PENDING_MANAGER_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'PROCURED'
  | 'FULFILLED'
  | 'CANCELLED'

export type GadgetType = 'LAPTOP' | 'MONITOR' | 'KEYBOARD' | 'MOUSE' | 'HEADSET' | 'OTHER'

export interface GadgetRequest {
  id: string
  requesterId: string
  requesterName: string
  gadgetType: GadgetType
  justification: string
  status: GadgetRequestStatus
  reviewNote: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateGadgetRequestBody {
  gadgetType: GadgetType
  justification: string
}

export interface ReviewGadgetRequestBody {
  decision: 'APPROVE' | 'REJECT'
  note?: string
}
