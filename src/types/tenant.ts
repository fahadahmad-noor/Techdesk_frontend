// Matches tenant-service's TenantStatus enum exactly (PENDING was missing here previously —
// a tenant mid-provisioning would render with a misleading "danger" badge and be uncountable
// in dashboard stats).
export type TenantStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED'
export type TenantPlan = 'BASIC' | 'PREMIUM' | 'ENTERPRISE'

export interface TenantSummary {
  id: string
  companyName: string
  schemaName: string
  status: TenantStatus
  plan: TenantPlan
  createdAt: string
}

export interface Tenant extends TenantSummary {
  adminEmail: string
}

export interface CreateTenantRequest {
  companyName: string
  plan: TenantPlan
  adminEmail: string
  adminFirstName: string
  adminLastName: string
}

export interface UpdateTenantStatusRequest {
  status: TenantStatus
}
