import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Ticket, Cpu, AlertCircle, Clock } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { ticketApi } from '@/api/ticketApi'
import { gadgetApi } from '@/api/gadgetApi'

function StatCard({ title, value, icon: Icon, loading }: {
  title: string; value?: number; icon: React.ElementType; loading: boolean
}) {
  return (
    <Card className="transition-all duration-150 ease-out hover:border-border/80">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs text-muted-foreground font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="text-2xl font-bold text-foreground tabular-nums">{value ?? 0}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function EmployeeDashboard() {
  const { data: tickets, isLoading: ticketsLoading } = useQuery({
    queryKey: ['my-tickets', { page: 0, size: 5 }],
    queryFn: () => ticketApi.myTickets({ page: 0, size: 5 }),
  })

  const { data: gadgets, isLoading: gadgetsLoading } = useQuery({
    queryKey: ['my-gadgets', { page: 0, size: 3 }],
    queryFn: () => gadgetApi.myRequests({ page: 0, size: 3 }),
  })

  const openCount = tickets?.content.filter((t) => t.status === 'OPEN').length ?? 0
  const inProgressCount = tickets?.content.filter((t) => t.status === 'IN_PROGRESS').length ?? 0
  const criticalCount = tickets?.content.filter((t) => t.priority === 'CRITICAL').length ?? 0

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6 animate-fade-in">
        {/* Stats bento grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Open Tickets" value={openCount} icon={Ticket} loading={ticketsLoading} />
          <StatCard title="In Progress" value={inProgressCount} icon={Clock} loading={ticketsLoading} />
          <StatCard title="Critical Priority" value={criticalCount} icon={AlertCircle} loading={ticketsLoading} />
          <StatCard title="Gadget Requests" value={gadgets?.totalElements} icon={Cpu} loading={gadgetsLoading} />
        </div>

        {/* Quick action */}
        <div className="flex gap-3">
          <Button asChild id="btn-create-ticket">
            <Link to="/employee/tickets/new">New Ticket</Link>
          </Button>
          <Button asChild variant="outline" id="btn-new-gadget">
            <Link to="/employee/gadgets">Request a Gadget</Link>
          </Button>
        </div>

        {/* Recent tickets */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            {ticketsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            ) : !tickets?.content.length ? (
              <p className="text-sm text-muted-foreground">No tickets yet. Create one above.</p>
            ) : (
              <div className="divide-y divide-border">
                {tickets.content.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/employee/tickets/${ticket.id}`}
                    id={`ticket-row-${ticket.id}`}
                    className="flex items-center justify-between py-3 hover:bg-accent/40 px-2 -mx-2 rounded transition-colors duration-150"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{ticket.title}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">
                        #{ticket.id.slice(0, 8)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <PriorityBadge priority={ticket.priority} />
                      <StatusBadge status={ticket.status} />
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
