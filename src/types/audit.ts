export interface AuditLog {
  id: string
  tenantId: string
  actorId: string | null
  actorEmail: string | null
  action: string
  entityType: string
  entityId: string | null
  oldValue: string | null
  newValue: string | null
  ipAddress: string | null
  userAgent: string | null
  timestamp: string
  signature: string | null
}

export interface AuditLogFilters {
  entityType?: string
  actorId?: string
  from?: string
  to?: string
  page?: number
  size?: number
}

export interface AuditVerificationResult {
  fromInclusive: string
  toInclusive: string
  totalChecked: number
  tamperedCount: number
  tamperedRecordIds: string[]
}
