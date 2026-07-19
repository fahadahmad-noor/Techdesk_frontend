import axiosInstance from '@/lib/axiosInstance'
import type {
  TicketSummaryReport, StaffPerformanceRow, CategoryBreakdownReport,
  AssetUtilizationReport, SlaBreachReport, ReportJobStatusResponse,
  ReportJobAccepted, ReportDateRange,
} from '@/types/report'

const POLL_INTERVAL_MS = 1500
const MAX_POLLS = 40

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Report endpoints answer 200 with the inline result for fast queries, or
 * 202 + jobId for slow ones. This helper hides that contract: on 202 it polls
 * the job status endpoint until READY, then fetches the stored result.
 */
async function fetchReport<T>(path: string, params?: ReportDateRange): Promise<T> {
  const res = await axiosInstance.get<T | ReportJobAccepted>(path, { params })
  if (res.status !== 202) return res.data as T

  const { jobId } = res.data as ReportJobAccepted
  for (let i = 0; i < MAX_POLLS; i++) {
    await sleep(POLL_INTERVAL_MS)
    const status = await axiosInstance
      .get<ReportJobStatusResponse>(`/reports/jobs/${jobId}/status`)
      .then((r) => r.data)
    if (status.status === 'READY') {
      return axiosInstance.get<T>(`/reports/jobs/${jobId}/result`).then((r) => r.data)
    }
    if (status.status === 'FAILED') {
      throw new Error(status.errorMessage ?? 'Report generation failed')
    }
  }
  throw new Error('Report generation timed out')
}

export const reportApi = {
  ticketSummary: (range?: ReportDateRange) =>
    fetchReport<TicketSummaryReport>('/reports/ticket-summary', range),

  staffPerformance: (range?: ReportDateRange) =>
    fetchReport<StaffPerformanceRow[]>('/reports/staff-performance', range),

  categoryBreakdown: (range?: ReportDateRange) =>
    fetchReport<CategoryBreakdownReport>('/reports/category-breakdown', range),

  assetUtilization: () =>
    fetchReport<AssetUtilizationReport>('/reports/asset-utilization'),

  slaBreaches: (range?: ReportDateRange) =>
    fetchReport<SlaBreachReport>('/reports/sla-breaches', range),

  /** Downloads a backend-generated CSV/PDF export and saves it via the browser. */
  download: async (type: string, format: 'csv' | 'pdf', range?: ReportDateRange) => {
    const res = await axiosInstance.get<Blob>(`/reports/export/${type}`, {
      params: { format, ...range },
      responseType: 'blob',
    })
    const disposition = res.headers['content-disposition'] as string | undefined
    const filename =
      disposition?.match(/filename="?([^";]+)"?/)?.[1] ?? `${type}.${format}`
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    return filename
  },
}
