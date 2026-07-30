import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { AuditLog, AuditLogFilters, AuditVerificationResult } from '@/types/audit'

export const auditApi = {
  list: (filters?: AuditLogFilters) =>
    axiosInstance.get<Page<AuditLog>>('/audit-logs', { params: filters }).then((r) => r.data),

  verify: (from: string, to: string) =>
    axiosInstance.get<AuditVerificationResult>('/audit-logs/verify', { params: { from, to } }).then((r) => r.data),
}
