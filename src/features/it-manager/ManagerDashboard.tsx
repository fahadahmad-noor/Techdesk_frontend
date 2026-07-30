import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Ticket, Users, CheckSquare, AlertTriangle } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { ticketApi } from '@/api/ticketApi'
import { gadgetApi } from '@/api/gadgetApi'

function StatCard({ title, value, icon: Icon, to, loading }: {
  title: string; value?: number; icon: React.ElementType; to: string; loading: boolean
}) {
  return (
    <Link to={to} id={`stat-card-${title.replace(/\s/g, '-').toLowerCase()}`}>
      <Card className="transition-all duration-150 ease-out hover:border-primary/30 hover:bg-accent/30 cursor-pointer">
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
    </Link>
  )
}

export function ManagerDashboard() {
  const { data: tickets, isLoading: tLoading } = useQuery({
    queryKey: ['all-tickets', { page: 0 }],
    queryFn: () => ticketApi.list({ page: 0, size: 5 }),
  })
  const { data: pendingGadgets, isLoading: gLoading } = useQuery({
    queryKey: ['gadget-approvals', { page: 0 }],
    queryFn: () => gadgetApi.pendingApprovals({ page: 0, size: 3 }),
  })
  const { data: workload, isLoading: wLoading } = useQuery({
    queryKey: ['staff-workload'],
    queryFn: ticketApi.staffWorkload,
  })

  const criticalOpen = tickets?.content.filter((t) => t.priority === 'CRITICAL' && t.status === 'OPEN').length ?? 0

  return (
    <AppShell title="Manager Dashboard">
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Tickets" value={tickets?.totalElements} icon={Ticket} to="/it-manager/tickets" loading={tLoading} />
          <StatCard title="Critical Open" value={criticalOpen} icon={AlertTriangle} to="/it-manager/tickets" loading={tLoading} />
          <StatCard title="Pending Approvals" value={pendingGadgets?.totalElements} icon={CheckSquare} to="/it-manager/gadgets" loading={gLoading} />
          <StatCard title="IT Staff Members" value={workload?.length} icon={Users} to="/it-manager/workload" loading={wLoading} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Recent tickets */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Tickets</CardTitle>
              <Button asChild variant="ghost" size="sm"><Link to="/it-manager/tickets">View all</Link></Button>
            </CardHeader>
            <CardContent>
              {tLoading ? (
                <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
              ) : (
                <div className="divide-y divide-border">
                  {(tickets?.content ?? []).map((t) => (
                    <Link key={t.id} to={`/it-manager/tickets/${t.id}`} id={`mgr-ticket-${t.id}`}
                      className="flex items-center justify-between py-2.5 hover:bg-accent/30 px-1 -mx-1 rounded transition-colors duration-150">
                      <div>
                        <p className="text-xs font-medium text-foreground line-clamp-1">{t.title}</p>
                        <p className="text-[10px] text-muted-foreground">{t.assignedTo ? `Assigned · #${t.assignedTo.slice(0, 8)}` : 'Unassigned'}</p>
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

          {/* Pending approvals */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Pending Gadget Approvals</CardTitle>
              <Button asChild variant="ghost" size="sm"><Link to="/it-manager/gadgets">View all</Link></Button>
            </CardHeader>
            <CardContent>
              {gLoading ? (
                <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
              ) : !(pendingGadgets?.content.length) ? (
                <p className="text-sm text-muted-foreground">No pending approvals.</p>
              ) : (
                <div className="divide-y divide-border">
                  {pendingGadgets.content.map((r) => (
                    <div key={r.id} id={`mgr-gadget-${r.id}`} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-xs font-medium text-foreground">{r.gadgetType.replace('_', ' ')}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">#{r.employeeId.slice(0, 8)}</p>
                      </div>
                      <Button asChild variant="outline" size="sm">
                        <Link to="/it-manager/gadgets">Review</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
