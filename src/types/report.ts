export interface TicketSummaryReport {
  total: number
  open: number
  resolved: number
  avgResolutionHours: number
  from: string
  to: string
}

export interface StaffPerformanceRow {
  staffId: string
  staffName: string
  resolvedCount: number
  avgResolutionHours: number
  slaComplianceRate: number
  responseComplianceRate: number
}

export interface CategoryCount {
  categoryId: string
  categoryName: string
  count: number
}

export interface CategoryBreakdownReport {
  categories: CategoryCount[]
  top3: CategoryCount[]
}

export interface AssetUtilizationReport {
  total: number
  assigned: number
  available: number
  underRepair: number
  other: number
  utilizationRate: number
}

export interface NamedCount {
  name: string
  breachCount: number
}

export interface PeriodCount {
  period: string
  breachCount: number
}

export interface SlaBreachReport {
  totalBreaches: number
  byCategory: NamedCount[]
  byStaff: NamedCount[]
  byPeriod: PeriodCount[]
}

export type ReportJobStatus = 'RUNNING' | 'READY' | 'FAILED'

export interface ReportJobAccepted {
  jobId: string
  status: ReportJobStatus
}

export interface ReportJobStatusResponse {
  jobId: string
  status: ReportJobStatus
  errorMessage?: string
  createdAt: string
  completedAt?: string
}

export interface ReportDateRange {
  from?: string
  to?: string
}
