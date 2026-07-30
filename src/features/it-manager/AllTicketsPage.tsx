import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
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

export function AllTicketsPage() {
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['all-tickets', { page, status, priority }],
    queryFn: () => ticketApi.list({ page, size: 20, status: status || undefined, priority: priority || undefined }),
  })

  const tickets = data?.content ?? []

  return (
    <AppShell title="All Tickets">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Select id="filter-all-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} className="w-36">
              <option value="">All Status</option>
              {(['OPEN', 'AUTO_ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_EMPLOYEE', 'WAITING_FOR_APPROVAL', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REOPENED', 'CANCELLED'] as TicketStatus[]).map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </Select>
            <Select id="filter-all-priority" value={priority} onChange={(e) => { setPriority(e.target.value); setPage(0) }} className="w-32">
              <option value="">All Priority</option>
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
            {(status || priority) && (
              <Button id="clear-filters-btn" variant="ghost" size="sm" onClick={() => { setStatus(''); setPriority(''); setPage(0) }}>Clear</Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{data?.totalElements ?? 0} tickets total</p>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                ))}
              </div>
            ) : !tickets.length ? (
              <EmptyState icon={Ticket} title="No tickets match" description="Adjust your filters to see tickets." />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Ticket</span>
                  <span>Assignee</span>
                  <span>Priority</span>
                  <span>Status</span>
                  <span>Created</span>
                </div>
                {tickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/it-manager/tickets/${ticket.id}`}
                    id={`all-ticket-${ticket.id}`}
                    className="grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-4 px-5 py-3.5 hover:bg-accent/40 transition-colors duration-150"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground line-clamp-1">{ticket.title}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">#{ticket.id.slice(0, 8)} · {ticket.categoryName}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{ticket.assignedTo ? `#${ticket.assignedTo.slice(0, 8)}` : '—'}</span>
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                    <span className="text-xs text-muted-foreground tabular-nums">{formatDate(ticket.createdAt)}</span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {(data?.totalPages ?? 0) > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Page {page + 1} of {data?.totalPages}</p>
            <div className="flex gap-2">
              <Button id="prev-all-btn" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button id="next-all-btn" variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1) - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
