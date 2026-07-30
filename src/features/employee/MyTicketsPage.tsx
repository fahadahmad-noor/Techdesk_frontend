import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus, Filter } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { EmptyState } from '@/components/EmptyState'
import { ticketApi } from '@/api/ticketApi'
import type { TicketStatus, Priority } from '@/types/ticket'
import { Ticket } from 'lucide-react'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function MyTicketsPage() {
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['my-tickets', { page, status, priority }],
    queryFn: () => ticketApi.myTickets({ page, size: 10, status: status || undefined, priority: priority || undefined }),
  })

  const tickets = data?.content ?? []
  const totalPages = data?.totalPages ?? 0

  return (
    <AppShell title="My Tickets">
      <div className="space-y-4 animate-fade-in">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select
              id="filter-status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(0) }}
              className="w-36"
            >
              <option value="">All Status</option>
              {(['OPEN', 'AUTO_ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_EMPLOYEE', 'WAITING_FOR_APPROVAL', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REOPENED', 'CANCELLED'] as TicketStatus[]).map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </Select>
            <Select
              id="filter-priority"
              value={priority}
              onChange={(e) => { setPriority(e.target.value); setPage(0) }}
              className="w-32"
            >
              <option value="">All Priority</option>
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
            {(status || priority) && (
              <Button
                id="btn-clear-filters"
                variant="ghost"
                size="sm"
                onClick={() => { setStatus(''); setPriority(''); setPage(0) }}
              >
                Clear
              </Button>
            )}
          </div>
          <Button asChild id="btn-new-ticket" size="sm">
            <Link to="/employee/tickets/new">
              <Plus className="h-4 w-4" /> New Ticket
            </Link>
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : !tickets.length ? (
              <EmptyState
                icon={Ticket}
                title="No tickets found"
                description="Create a new ticket or adjust your filters."
                action={
                  <Button asChild size="sm">
                    <Link to="/employee/tickets/new">Create Ticket</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Title</span>
                  <span>Priority</span>
                  <span>Status</span>
                  <span>Created</span>
                </div>
                {tickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/employee/tickets/${ticket.id}`}
                    id={`ticket-row-${ticket.id}`}
                    className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-5 py-3.5 hover:bg-accent/40 transition-colors duration-150"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground line-clamp-1">{ticket.title}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">#{ticket.id.slice(0, 8)}</p>
                    </div>
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                    <span className="text-xs text-muted-foreground tabular-nums">{formatDate(ticket.createdAt)}</span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Page {page + 1} of {totalPages} · {data?.totalElements} total
            </p>
            <div className="flex gap-2">
              <Button
                id="btn-prev-page"
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                id="btn-next-page"
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
