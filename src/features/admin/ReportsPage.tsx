import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Download, BarChart3, Ticket, CheckCircle2, TimerReset, ShieldAlert, FileText } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { LineChart, BarList, DonutChart, ChartEmpty, SERIES_COLORS } from '@/components/charts'
import { reportApi } from '@/api/reportApi'
import type { ReportDateRange } from '@/types/report'

function isoDaysAgo(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

const EXPORT_TYPES = [
  { value: 'ticket-summary', label: 'Ticket Summary' },
  { value: 'staff-performance', label: 'Staff Performance' },
  { value: 'category-breakdown', label: 'Category Breakdown' },
  { value: 'asset-utilization', label: 'Asset Utilization' },
  { value: 'sla-breaches', label: 'SLA Breaches' },
]

function StatTile({ label, value, icon: Icon, loading }: {
  label: string; value: string; icon: React.ElementType; loading: boolean
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground font-medium">{label}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        {loading
          ? <Skeleton className="h-8 w-16 mt-1.5" />
          : <p className="text-2xl font-bold text-foreground mt-1">{value}</p>}
      </CardContent>
    </Card>
  )
}

export function ReportsPage() {
  const [from, setFrom] = useState(() => isoDaysAgo(30))
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10))
  const range: ReportDateRange = { from, to }

  const summary = useQuery({
    queryKey: ['report-summary', range],
    queryFn: () => reportApi.ticketSummary(range),
  })
  const staff = useQuery({
    queryKey: ['report-staff', range],
    queryFn: () => reportApi.staffPerformance(range),
  })
  const categories = useQuery({
    queryKey: ['report-categories', range],
    queryFn: () => reportApi.categoryBreakdown(range),
  })
  const assets = useQuery({
    queryKey: ['report-assets'],
    queryFn: reportApi.assetUtilization,
  })
  const breaches = useQuery({
    queryKey: ['report-breaches', range],
    queryFn: () => reportApi.slaBreaches(range),
  })

  const anyGenerating =
    summary.isLoading || staff.isLoading || categories.isLoading || breaches.isLoading

  const [exportType, setExportType] = useState('ticket-summary')
  const exportMutation = useMutation({
    mutationFn: ({ format }: { format: 'csv' | 'pdf' }) =>
      reportApi.download(exportType, format, range),
    onSuccess: (filename) => toast.success(`${filename} downloaded`),
    onError: () => toast.error('Export failed'),
  })

  return (
    <AppShell title="Reports & Analytics">
      <div className="space-y-5 animate-fade-in">
        {/* Filters — one row above the charts */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="report-from">From</Label>
            <Input id="report-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="h-8 w-40" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-to">To</Label>
            <Input id="report-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="h-8 w-40" />
          </div>
          <div className="flex gap-1.5">
            {[7, 30, 90].map((d) => (
              <Button key={d} id={`btn-range-${d}d`} variant="outline" size="sm"
                onClick={() => { setFrom(isoDaysAgo(d)); setTo(new Date().toISOString().slice(0, 10)) }}>
                {d}d
              </Button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {anyGenerating && (
              <span className="text-xs text-muted-foreground animate-pulse">Generating reports…</span>
            )}
            <Select
              id="select-export-type"
              value={exportType}
              onChange={(e) => setExportType(e.target.value)}
              className="h-8 w-44"
            >
              {EXPORT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
            <Button
              id="btn-export-csv" variant="outline" size="sm"
              onClick={() => exportMutation.mutate({ format: 'csv' })}
              disabled={exportMutation.isPending}
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              id="btn-export-pdf" variant="outline" size="sm"
              onClick={() => exportMutation.mutate({ format: 'pdf' })}
              disabled={exportMutation.isPending}
            >
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        </div>

        {/* Summary tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile label="Total Tickets" value={String(summary.data?.total ?? 0)} icon={Ticket} loading={summary.isLoading} />
          <StatTile label="Open" value={String(summary.data?.open ?? 0)} icon={BarChart3} loading={summary.isLoading} />
          <StatTile label="Resolved" value={String(summary.data?.resolved ?? 0)} icon={CheckCircle2} loading={summary.isLoading} />
          <StatTile
            label="Avg. Resolution"
            value={summary.data ? `${summary.data.avgResolutionHours.toFixed(1)}h` : '—'}
            icon={TimerReset}
            loading={summary.isLoading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* SLA breach trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                SLA Breaches over Time
                <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
                  {breaches.data ? `${breaches.data.totalBreaches} total` : ''}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {breaches.isLoading ? <Skeleton className="h-44 w-full" /> : (
                <LineChart
                  data={(breaches.data?.byPeriod ?? []).map((p) => ({ label: p.period, value: p.breachCount }))}
                  color={SERIES_COLORS[3]}
                />
              )}
            </CardContent>
          </Card>

          {/* Category breakdown */}
          <Card>
            <CardHeader><CardTitle>Tickets by Category</CardTitle></CardHeader>
            <CardContent>
              {categories.isLoading ? <Skeleton className="h-44 w-full" /> : (
                <DonutChart
                  data={(categories.data?.categories ?? []).map((c) => ({ label: c.categoryName, value: c.count }))}
                  centerLabel="tickets"
                />
              )}
            </CardContent>
          </Card>

          {/* Staff performance */}
          <Card>
            <CardHeader><CardTitle>Staff Performance — Tickets Resolved</CardTitle></CardHeader>
            <CardContent>
              {staff.isLoading ? <Skeleton className="h-44 w-full" /> : !staff.data?.length ? <ChartEmpty /> : (
                <BarList
                  data={staff.data.map((s) => ({
                    label: s.staffName,
                    value: s.resolvedCount,
                    hint: `· ${Math.round(s.slaComplianceRate * 100)}% SLA`,
                  }))}
                  color={SERIES_COLORS[0]}
                />
              )}
            </CardContent>
          </Card>

          {/* Asset utilization */}
          <Card>
            <CardHeader>
              <CardTitle>
                Asset Utilization
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  {assets.data ? `${Math.round(assets.data.utilizationRate * 100)}% in use` : ''}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assets.isLoading ? <Skeleton className="h-44 w-full" /> : assets.data ? (
                <DonutChart
                  centerLabel="assets"
                  data={[
                    { label: 'Assigned', value: assets.data.assigned },
                    { label: 'Available', value: assets.data.available },
                    { label: 'Under repair', value: assets.data.underRepair },
                    { label: 'Other', value: assets.data.other },
                  ]}
                />
              ) : <ChartEmpty />}
            </CardContent>
          </Card>

          {/* Breaches by staff */}
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>SLA Breaches by Staff Member</CardTitle></CardHeader>
            <CardContent>
              {breaches.isLoading ? <Skeleton className="h-32 w-full" /> : !breaches.data?.byStaff.length ? (
                <ChartEmpty label="No breaches in this range — nice work." />
              ) : (
                <BarList
                  data={breaches.data.byStaff.map((b) => ({ label: b.name, value: b.breachCount }))}
                  color={SERIES_COLORS[2]}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
