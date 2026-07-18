import { useQuery } from '@tanstack/react-query'
import { Users, TrendingUp } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { ticketApi } from '@/api/ticketApi'
import { cn } from '@/lib/utils'

export function StaffWorkloadPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['staff-workload'],
    queryFn: ticketApi.staffWorkload,
    refetchInterval: 30_000,
  })

  const maxCount = Math.max(...(data?.map((s) => s.openCount) ?? [0]), 1)

  return (
    <AppShell title="Staff Workload">
      <div className="space-y-5 animate-fade-in">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Staff Workload</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time open ticket distribution across IT staff. Refreshes every 30 seconds.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4" /> Open Tickets per Staff Member
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-3 w-8" />
                    </div>
                    <Skeleton className="h-2 w-full rounded-full" />
                  </div>
                ))}
              </div>
            ) : !data?.length ? (
              <EmptyState icon={Users} title="No staff data" description="Staff workload will appear here once tickets are assigned." />
            ) : (
              <div className="space-y-4">
                {[...data].sort((a, b) => b.openCount - a.openCount).map((staff) => {
                  const pct = (staff.openCount / maxCount) * 100
                  const isHeavy = pct >= 80
                  const isMedium = pct >= 50 && pct < 80
                  return (
                    <div key={staff.staffId} id={`workload-${staff.staffId}`} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">{staff.staffName}</span>
                        <span className={cn(
                          'text-xs font-semibold tabular-nums',
                          isHeavy ? 'text-rose-400' : isMedium ? 'text-amber-400' : 'text-emerald-400'
                        )}>
                          {staff.openCount} open
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500 ease-out',
                            isHeavy ? 'bg-rose-400' : isMedium ? 'bg-amber-400' : 'bg-emerald-400'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
