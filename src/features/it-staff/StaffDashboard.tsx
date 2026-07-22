import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Ticket, Package, Clock } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { EmptyState } from '@/components/EmptyState'
import { ticketApi } from '@/api/ticketApi'
import { getUserId } from '@/lib/jwt'

function StatCard({ title, value, icon: Icon, loading }: { title: string; value?: number; icon: React.ElementType; loading: boolean }) {
  return (
    <Card className="transition-all duration-150 ease-out hover:border-border/80">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs text-muted-foreground font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-16" /> : (
          <p className="text-2xl font-bold text-foreground tabular-nums">{value ?? 0}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function StaffDashboard() {
  const token = localStorage.getItem('accessToken') ?? ''
  const userId = getUserId(token) ?? ''

  const { data: assigned, isLoading } = useQuery({
    queryKey: ['assigned-tickets', userId, { page: 0 }],
    queryFn: () => ticketApi.assignedToMe(userId, { page: 0, size: 5 }),
    enabled: !!userId,
  })

  const openCount = assigned?.content.filter((t) => t.status === 'OPEN').length ?? 0
  const inProgressCount = assigned?.content.filter((t) => t.status === 'IN_PROGRESS').length ?? 0

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard title="Assigned to Me" value={assigned?.totalElements} icon={Ticket} loading={isLoading} />
          <StatCard title="Open" value={openCount} icon={Clock} loading={isLoading} />
          <StatCard title="In Progress" value={inProgressCount} icon={Package} loading={isLoading} />
        </div>

        <div className="flex gap-3">
          <Button asChild id="btn-view-tickets" size="sm">
            <Link to="/it-staff/tickets">View My Tickets</Link>
          </Button>
          <Button asChild variant="outline" id="btn-asset-lookup" size="sm">
            <Link to="/it-staff/assets">Asset Lookup</Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recently Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : !(assigned?.content.length) ? (
              <EmptyState icon={Ticket} title="No tickets assigned" description="Tickets assigned to you will appear here." />
            ) : (
              <div className="divide-y divide-border">
                {assigned.content.map((t) => (
                  <Link key={t.id} to={`/it-staff/tickets/${t.id}`} id={`staff-ticket-${t.id}`}
                    className="flex items-center justify-between py-3 hover:bg-accent/30 px-1 -mx-1 rounded transition-colors duration-150">
                    <div>
                      <p className="text-sm font-medium text-foreground line-clamp-1">{t.title}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">#{t.id.slice(0, 8)}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
