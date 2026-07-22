import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { EmptyState } from '@/components/EmptyState'
import { ticketApi } from '@/api/ticketApi'
import type { TicketStatus } from '@/types/ticket'
import { Ticket as TicketIcon } from 'lucide-react'
import { getUserId } from '@/lib/jwt'

// Mirrors the backend TicketStatusMachine transitions available to the IT_STAFF role
const ALLOWED_TRANSITIONS: Partial<Record<TicketStatus, TicketStatus[]>> = {
  OPEN: [],
  AUTO_ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['WAITING_FOR_EMPLOYEE', 'WAITING_FOR_APPROVAL', 'ESCALATED', 'RESOLVED'],
  WAITING_FOR_EMPLOYEE: ['IN_PROGRESS'],
  WAITING_FOR_APPROVAL: [],
  ESCALATED: [],
  REOPENED: ['IN_PROGRESS'],
  RESOLVED: [],
  CLOSED: [],
  CANCELLED: [],
}

export function AssignedTicketsPage() {
  const [page, setPage] = useState(0)
  const queryClient = useQueryClient()
  const token = localStorage.getItem('accessToken') ?? ''
  const userId = getUserId(token) ?? ''

  const { data, isLoading } = useQuery({
    queryKey: ['assigned-tickets', userId, { page }],
    queryFn: () => ticketApi.assignedToMe(userId, { page, size: 15 }),
    enabled: !!userId,
  })

  // Optimistic status update — the Task 25 challenge
  const statusMutation = useMutation({
    mutationFn: ({ id, status, version }: { id: string; status: TicketStatus; version: number }) =>
      ticketApi.updateStatus(id, { newStatus: status, version }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['assigned-tickets'] })
      const prev = queryClient.getQueryData(['assigned-tickets', { page }])
      queryClient.setQueryData<typeof data>(['assigned-tickets', { page }], (old) => {
        if (!old) return old
        return {
          ...old,
          content: old.content.map((t) => (t.id === id ? { ...t, status } : t)),
        }
      })
      return { prev }
    },
    onError: (err: unknown, _vars, ctx) => {
      queryClient.setQueryData(['assigned-tickets', { page }], ctx?.prev)
      const axiosErr = err as { response?: { status?: number; data?: { currentStatus?: string } } }
      if (axiosErr.response?.status === 409) {
        toast.error(`Conflict! Ticket was changed by someone else. Status is now: ${axiosErr.response.data?.currentStatus}`)
      } else {
        toast.error('Failed to update ticket status')
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['assigned-tickets'] }),
    onSuccess: () => toast.success('Status updated'),
  })

  const tickets = data?.content ?? []
  const totalPages = data?.totalPages ?? 0

  return (
    <AppShell title="Assigned Tickets">
      <div className="space-y-4 animate-fade-in">
        <p className="text-sm text-muted-foreground">
          {data?.totalElements ?? 0} tickets assigned to you
        </p>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-8 w-32" />
                  </div>
                ))}
              </div>
            ) : !tickets.length ? (
              <EmptyState icon={TicketIcon} title="No tickets assigned" description="Tickets assigned to you will appear here." />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Ticket</span>
                  <span>Priority</span>
                  <span>Reporter</span>
                  <span>Status Action</span>
                </div>
                {tickets.map((ticket) => {
                  const next = ALLOWED_TRANSITIONS[ticket.status] ?? []
                  return (
                    <div
                      key={ticket.id}
                      id={`assigned-ticket-${ticket.id}`}
                      className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-5 py-3.5 hover:bg-accent/30 transition-colors duration-150"
                    >
                      <div>
                        <Link
                          to={`/it-staff/tickets/${ticket.id}`}
                          className="text-sm font-medium text-foreground hover:text-primary transition-colors duration-150 line-clamp-1"
                        >
                          {ticket.title}
                        </Link>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-muted-foreground font-mono">#{ticket.id.slice(0, 8)}</span>
                          <StatusBadge status={ticket.status} />
                        </div>
                      </div>
                      <PriorityBadge priority={ticket.priority} />
                      <span className="text-xs text-muted-foreground">{ticket.categoryName}</span>
                      <div className="w-36">
                        {next.length > 0 ? (
                          <Select
                            id={`status-select-${ticket.id}`}
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                statusMutation.mutate({
                                  id: ticket.id,
                                  status: e.target.value as TicketStatus,
                                  version: ticket.version,
                                })
                              }
                            }}
                            disabled={statusMutation.isPending && statusMutation.variables?.id === ticket.id}
                          >
                            <option value="">Move to...</option>
                            {next.map((s) => (
                              <option key={s} value={s}>{s.replace('_', ' ')}</option>
                            ))}
                          </Select>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">No transitions</span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Page {page + 1} of {totalPages}</p>
            <div className="flex gap-2">
              <Button id="prev-page-btn" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button id="next-page-btn" variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
