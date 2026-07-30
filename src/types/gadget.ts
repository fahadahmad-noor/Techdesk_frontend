export type GadgetRequestStatus =
  | 'REQUESTED'
  | 'PENDING_MANAGER_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'IN_PROCUREMENT'
  | 'READY_FOR_PICKUP'
  | 'ASSIGNED'
  | 'CANCELLED'

// Matches GadgetRequestService.GADGET_TO_ASSET_CATEGORY plus OTHER (routes straight to
// procurement, no asset-category mapping) — the full seeded gadget_type_approval_rules set.
export type GadgetType =
  | 'LAPTOP' | 'MONITOR' | 'KEYBOARD' | 'MOUSE' | 'HEADPHONES' | 'PRINTER' | 'ROUTER' | 'OTHER'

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
