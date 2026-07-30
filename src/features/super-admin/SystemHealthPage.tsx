import { useQuery } from '@tanstack/react-query'
import { Activity, CheckCircle2, XCircle, AlertTriangle, RefreshCw, ServerOff } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { systemApi } from '@/api/systemApi'
import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<string, { icon: React.ElementType; cls: string; label: string }> = {
  UP: { icon: CheckCircle2, cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30', label: 'Up' },
  DOWN: { icon: XCircle, cls: 'text-red-400 bg-red-500/10 border-red-500/30', label: 'Down' },
  UNREACHABLE: { icon: XCircle, cls: 'text-red-400 bg-red-500/10 border-red-500/30', label: 'Unreachable' },
  NO_INSTANCES: { icon: ServerOff, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/30', label: 'No instances' },
}

function statusStyle(status: string) {
  return STATUS_STYLES[status] ?? { icon: AlertTriangle, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/30', label: status }
}

export function SystemHealthPage() {
  const { data, isLoading, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['system-health'],
    queryFn: systemApi.health,
    refetchInterval: 30_000,
  })

  return (
    <AppShell title="System Health">
      <div className="space-y-4 animate-fade-in max-w-3xl">
        {/* Overall banner */}
        <div className="flex items-center gap-3">
          {isLoading ? (
            <Skeleton className="h-10 w-64" />
          ) : data ? (
            <div
              id="overall-health-banner"
              className={cn(
                'flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-sm font-medium',
                data.overall === 'UP'
                  ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                  : data.overall === 'DEGRADED'
                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                    : 'text-red-400 bg-red-500/10 border-red-500/30'
              )}
            >
              <Activity className="h-4 w-4" />
              {data.overall === 'UP' ? 'All systems operational'
                : data.overall === 'DEGRADED' ? 'Partial outage — some services are unhealthy'
                : 'Major outage — no services reachable'}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Could not load system health.</p>
          )}
          <div className="ml-auto flex items-center gap-2">
            {dataUpdatedAt > 0 && (
              <span className="text-[10px] text-muted-foreground tabular-nums">
                Updated {new Date(dataUpdatedAt).toLocaleTimeString()}
              </span>
            )}
            <Button id="btn-refresh-health" variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Refresh
            </Button>
          </div>
        </div>

        {/* Per-service grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {isLoading
            ? [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-20 w-full" />)
            : (data?.services ?? []).map((s) => {
                const style = statusStyle(s.status)
                const Icon = style.icon
                return (
                  <Card key={s.service} id={`health-${s.service}`}>
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{s.service}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {s.instances} instance{s.instances === 1 ? '' : 's'} registered
                          </p>
                        </div>
                        <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium flex-shrink-0', style.cls)}>
                          <Icon className="h-3.5 w-3.5" /> {style.label}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
        </div>

        <p className="text-[10px] text-muted-foreground">
          Health is aggregated by the API gateway from each service's actuator endpoint and refreshes every 30 seconds.
        </p>
      </div>
    </AppShell>
  )
}
