import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { MessageSquare, Paperclip, Clock } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { Spinner } from '@/components/Spinner'
import { ticketApi } from '@/api/ticketApi'
import { useAuth } from '@/auth/AuthContext'
import type { TicketStatus, TicketDetail } from '@/types/ticket'

const STAFF_STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED']

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function TicketDetailPage({ basePath = '/employee' }: { basePath?: string }) {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [comment, setComment] = useState('')
  const isStaff = user?.role === 'IT_STAFF' || user?.role === 'IT_MANAGER' || user?.role === 'COMPANY_ADMIN'

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => ticketApi.get(id!),
    enabled: !!id,
  })

  // Optimistic status update with 409 rollback
  const statusMutation = useMutation({
    mutationFn: (newStatus: TicketStatus) =>
      ticketApi.updateStatus(id!, { status: newStatus, version: ticket!.version }),
    onMutate: async (newStatus) => {
      await queryClient.cancelQueries({ queryKey: ['ticket', id] })
      const prev = queryClient.getQueryData<TicketDetail>(['ticket', id])
      queryClient.setQueryData<TicketDetail>(['ticket', id], (old) =>
        old ? { ...old, status: newStatus } : old
      )
      return { prev }
    },
    onError: (err: unknown, _vars, ctx) => {
      queryClient.setQueryData(['ticket', id], ctx?.prev)
      const axiosErr = err as { response?: { status?: number; data?: { currentStatus?: string } } }
      if (axiosErr.response?.status === 409) {
        toast.error(`Conflict: ticket was updated elsewhere. Current status: ${axiosErr.response.data?.currentStatus ?? 'unknown'}`)
      } else {
        toast.error('Failed to update status')
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['ticket', id] }),
  })

  const commentMutation = useMutation({
    mutationFn: () => ticketApi.addComment(id!, { content: comment, isInternal: false }),
    onSuccess: () => {
      setComment('')
      toast.success('Comment added')
      queryClient.invalidateQueries({ queryKey: ['ticket', id] })
    },
    onError: () => toast.error('Failed to add comment'),
  })

  if (isLoading) {
    return (
      <AppShell title="Ticket">
        <div className="max-w-3xl space-y-4 animate-fade-in">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-40 w-full" />
        </div>
      </AppShell>
    )
  }

  if (!ticket) {
    return <AppShell title="Ticket not found"><p className="text-muted-foreground text-sm">Ticket not found.</p></AppShell>
  }

  return (
    <AppShell title={ticket.title}>
      <div className="max-w-3xl space-y-5 animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{ticket.title}</h2>
            <p className="text-xs text-muted-foreground font-mono mt-1">#{ticket.id.slice(0, 8)}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader><CardTitle>Description</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
              </CardContent>
            </Card>

            {/* Comments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Comments ({ticket.comments?.length ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(ticket.comments ?? []).map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center flex-shrink-0 text-xs font-medium text-foreground">
                      {c.authorName.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground">{c.authorName}</span>
                        <span className="text-[10px] text-muted-foreground">{formatTime(c.createdAt)}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{c.content}</p>
                    </div>
                  </div>
                ))}

                <div className="space-y-2 pt-2 border-t border-border">
                  <Textarea
                    id="comment-input"
                    placeholder="Add a comment..."
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <Button
                    id="btn-submit-comment"
                    size="sm"
                    onClick={() => commentMutation.mutate()}
                    disabled={!comment.trim() || commentMutation.isPending}
                  >
                    {commentMutation.isPending ? <Spinner size="sm" /> : 'Post Comment'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar meta */}
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Details</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Category</p>
                  <p className="text-foreground font-medium mt-0.5">{ticket.category}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Reporter</p>
                  <p className="text-foreground font-medium mt-0.5">{ticket.reporterName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Assignee</p>
                  <p className="text-foreground font-medium mt-0.5">{ticket.assigneeName ?? '— Unassigned'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Created</p>
                  <p className="text-foreground font-medium mt-0.5">{formatTime(ticket.createdAt)}</p>
                </div>
              </CardContent>
            </Card>

            {/* IT Staff / Manager status changer */}
            {isStaff && (
              <Card>
                <CardHeader><CardTitle>Update Status</CardTitle></CardHeader>
                <CardContent>
                  <Select
                    id="status-select"
                    value={ticket.status}
                    onChange={(e) => statusMutation.mutate(e.target.value as TicketStatus)}
                    disabled={statusMutation.isPending}
                  >
                    {STAFF_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </Select>
                  {statusMutation.isPending && (
                    <div className="flex items-center gap-2 mt-2">
                      <Spinner size="sm" />
                      <span className="text-xs text-muted-foreground">Updating...</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
