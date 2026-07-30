import { useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { MessageSquare, Clock, History, Lock, Paperclip, Download, Upload } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/StatusBadge'
import { PriorityBadge } from '@/components/PriorityBadge'
import { SlaIndicator } from '@/components/SlaIndicator'
import { Spinner } from '@/components/Spinner'
import { ticketApi } from '@/api/ticketApi'
import { fileApi } from '@/api/fileApi'
import { useAuth } from '@/auth/AuthContext'
import type { TicketStatus, TicketDetail } from '@/types/ticket'

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// Mirrors the backend TicketStatusMachine: current status + actor role → legal next statuses
const TRANSITIONS: Partial<Record<TicketStatus, Partial<Record<TicketStatus, string[]>>>> = {
  OPEN: { AUTO_ASSIGNED: ['COMPANY_ADMIN', 'IT_MANAGER'] },
  AUTO_ASSIGNED: { IN_PROGRESS: ['IT_STAFF', 'IT_MANAGER'] },
  IN_PROGRESS: {
    WAITING_FOR_EMPLOYEE: ['IT_STAFF', 'IT_MANAGER'],
    WAITING_FOR_APPROVAL: ['IT_STAFF', 'IT_MANAGER'],
    ESCALATED: ['IT_STAFF', 'IT_MANAGER'],
    RESOLVED: ['IT_STAFF', 'IT_MANAGER'],
  },
  WAITING_FOR_EMPLOYEE: { IN_PROGRESS: ['IT_STAFF', 'IT_MANAGER'] },
  WAITING_FOR_APPROVAL: { IN_PROGRESS: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  ESCALATED: {
    IN_PROGRESS: ['IT_MANAGER', 'COMPANY_ADMIN'],
    RESOLVED: ['IT_MANAGER', 'COMPANY_ADMIN'],
  },
  RESOLVED: {
    CLOSED: ['EMPLOYEE', 'IT_MANAGER', 'COMPANY_ADMIN'],
    REOPENED: ['EMPLOYEE', 'IT_MANAGER', 'COMPANY_ADMIN'],
  },
  REOPENED: { IN_PROGRESS: ['IT_STAFF', 'IT_MANAGER'] },
}

function allowedNextStatuses(current: TicketStatus, role: string): TicketStatus[] {
  const next = TRANSITIONS[current] ?? {}
  return (Object.keys(next) as TicketStatus[]).filter((s) => next[s]?.includes(role))
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function TicketDetailPage({ basePath: _basePath = '/employee' }: { basePath?: string }) {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [comment, setComment] = useState('')
  const [internal, setInternal] = useState(false)
  const isStaff = user?.role === 'IT_STAFF' || user?.role === 'IT_MANAGER' || user?.role === 'COMPANY_ADMIN'

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => ticketApi.get(id!),
    enabled: !!id,
  })

  // Optimistic status update with 409 rollback
  const statusMutation = useMutation({
    mutationFn: (newStatus: TicketStatus) =>
      ticketApi.updateStatus(id!, { newStatus, version: ticket!.version }),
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
      const axiosErr = err as { response?: { status?: number; data?: { currentStatus?: string; message?: string } } }
      if (axiosErr.response?.status === 409) {
        toast.error(`Conflict: ticket was updated elsewhere. Current status: ${axiosErr.response.data?.currentStatus ?? 'unknown'}`)
      } else {
        toast.error(axiosErr.response?.data?.message ?? 'Failed to update status')
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['ticket', id] }),
  })

  const commentMutation = useMutation({
    mutationFn: () => ticketApi.addComment(id!, { commentText: comment, isInternal: internal }),
    onSuccess: () => {
      setComment('')
      setInternal(false)
      toast.success('Comment added')
      queryClient.invalidateQueries({ queryKey: ['ticket', id] })
    },
    onError: () => toast.error('Failed to add comment'),
  })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const { data: attachments } = useQuery({
    queryKey: ['ticket-attachments', id],
    queryFn: () => fileApi.list('TICKET', id!),
    enabled: !!id,
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => fileApi.upload(file, 'TICKET', id!),
    onSuccess: () => {
      toast.success('File attached')
      queryClient.invalidateQueries({ queryKey: ['ticket-attachments', id] })
    },
    onError: (err: unknown) => {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr.response?.data?.message ?? 'Failed to upload file')
    },
  })

  const handleDownload = async (fileId: string, filename: string) => {
    try {
      const blob = await fileApi.download(fileId)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download file')
    }
  }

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

  const visibleComments = (ticket.comments ?? []).filter((c) => isStaff || !c.isInternal)

  return (
    <AppShell title={ticket.title}>
      <div className="max-w-3xl space-y-5 animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{ticket.title}</h2>
            <p className="text-xs text-muted-foreground font-mono mt-1">#{ticket.id.slice(0, 8)}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
            <SlaIndicator slaDueAt={ticket.slaDueAt} isBreached={ticket.isSlaBreached} status={ticket.status} compact />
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

            {/* Attachments */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  Attachments ({attachments?.length ?? 0})
                </CardTitle>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) uploadMutation.mutate(file)
                    e.target.value = ''
                  }}
                />
                <Button
                  id="btn-attach-file"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadMutation.isPending}
                >
                  {uploadMutation.isPending ? <Spinner size="sm" /> : <Upload className="h-3.5 w-3.5" />}
                  Attach file
                </Button>
              </CardHeader>
              <CardContent>
                {!attachments?.length ? (
                  <p className="text-xs text-muted-foreground">No files attached yet.</p>
                ) : (
                  <div className="divide-y divide-border">
                    {attachments.map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm text-foreground truncate">{f.originalFilename}</p>
                          <p className="text-[10px] text-muted-foreground">{formatBytes(f.sizeBytes)}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownload(f.id, f.originalFilename)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Comments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Comments ({visibleComments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {visibleComments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center flex-shrink-0 text-xs font-medium text-foreground">
                      {c.authorId === user?.userId ? 'Me' : c.authorId.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground">
                          {c.authorId === user?.userId ? 'You' : `User #${c.authorId.slice(0, 8)}`}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{formatTime(c.createdAt)}</span>
                        {c.isInternal && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 bg-amber-500/10 rounded px-1.5 py-0.5">
                            <Lock className="h-2.5 w-2.5" /> Internal
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{c.commentText}</p>
                    </div>
                  </div>
                ))}
                {!visibleComments.length && (
                  <p className="text-xs text-muted-foreground">No comments yet.</p>
                )}

                <div className="space-y-2 pt-2 border-t border-border">
                  <Textarea
                    id="comment-input"
                    placeholder="Add a comment..."
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <div className="flex items-center justify-between">
                    {isStaff ? (
                      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <input
                          id="comment-internal"
                          type="checkbox"
                          className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                          checked={internal}
                          onChange={(e) => setInternal(e.target.checked)}
                        />
                        Internal note (hidden from employee)
                      </label>
                    ) : <span />}
                    <Button
                      id="btn-submit-comment"
                      size="sm"
                      onClick={() => commentMutation.mutate()}
                      disabled={!comment.trim() || commentMutation.isPending}
                    >
                      {commentMutation.isPending ? <Spinner size="sm" /> : 'Post Comment'}
                    </Button>
                  </div>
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
                  <p className="text-muted-foreground">SLA</p>
                  <div className="mt-1">
                    <SlaIndicator slaDueAt={ticket.slaDueAt} isBreached={ticket.isSlaBreached} status={ticket.status} />
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground">Category</p>
                  <p className="text-foreground font-medium mt-0.5">{ticket.categoryName ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Reporter</p>
                  <p className="text-foreground font-medium mt-0.5 font-mono">
                    {ticket.reporterId === user?.userId ? 'You' : `#${ticket.reporterId.slice(0, 8)}`}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Assignee</p>
                  <p className="text-foreground font-medium mt-0.5 font-mono">
                    {ticket.assignedTo
                      ? ticket.assignedTo === user?.userId ? 'You' : `#${ticket.assignedTo.slice(0, 8)}`
                      : '— Unassigned'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Created</p>
                  <p className="text-foreground font-medium mt-0.5">{formatTime(ticket.createdAt)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Status changer — only legal transitions for the viewer's role */}
            {user && allowedNextStatuses(ticket.status, user.role).length > 0 && (
              <Card>
                <CardHeader><CardTitle>Update Status</CardTitle></CardHeader>
                <CardContent>
                  <Select
                    id="status-select"
                    value={ticket.status}
                    onChange={(e) => statusMutation.mutate(e.target.value as TicketStatus)}
                    disabled={statusMutation.isPending}
                  >
                    <option value={ticket.status} disabled>{ticket.status.replace(/_/g, ' ')}</option>
                    {allowedNextStatuses(ticket.status, user.role).map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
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

            {/* Assignment history */}
            {isStaff && !!ticket.assignmentHistory?.length && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-4 w-4" /> Assignment History
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {ticket.assignmentHistory.map((h) => (
                    <div key={h.id} className="text-xs">
                      <p className="text-foreground font-medium">{h.action.replace(/_/g, ' ')}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {h.assignedTo ? `→ #${h.assignedTo.slice(0, 8)}` : ''} · {formatTime(h.createdAt)}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
