import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { CheckSquare, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { gadgetApi } from '@/api/gadgetApi'

interface ReviewDialogProps {
  requestId: string
  decision: 'APPROVE' | 'REJECT'
  onClose: () => void
}

function ReviewDialog({ requestId, decision, onClose }: ReviewDialogProps) {
  const [note, setNote] = useState('')
  const queryClient = useQueryClient()

  const reviewMutation = useMutation({
    mutationFn: () =>
      decision === 'APPROVE'
        ? gadgetApi.approve(requestId)
        : gadgetApi.reject(requestId, { reason: note }),
    onSuccess: () => {
      toast.success(decision === 'APPROVE' ? 'Request approved' : 'Request rejected')
      queryClient.invalidateQueries({ queryKey: ['gadget-approvals'] })
      onClose()
    },
    onError: () => toast.error('Failed to process review'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm rounded-lg border border-border bg-card p-5 shadow-lg animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">
            {decision === 'APPROVE' ? 'Approve Request' : 'Reject Request'}
          </h3>
          <Button id="close-review-dialog" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Note {decision === 'REJECT' && <span className="text-destructive">*</span>}
            </label>
            <Textarea
              id="review-note-input"
              placeholder={decision === 'APPROVE' ? 'Optional approval note...' : 'Reason for rejection (required)'}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              id="confirm-review-btn"
              variant={decision === 'APPROVE' ? 'default' : 'destructive'}
              size="sm"
              onClick={() => reviewMutation.mutate()}
              disabled={reviewMutation.isPending || (decision === 'REJECT' && !note.trim())}
            >
              {reviewMutation.isPending ? <Spinner size="sm" /> : decision === 'APPROVE' ? 'Confirm Approval' : 'Confirm Rejection'}
            </Button>
            <Button id="cancel-review-btn" variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function GadgetApprovalsPage() {
  const [page, setPage] = useState(0)
  const [reviewing, setReviewing] = useState<{ id: string; decision: 'APPROVE' | 'REJECT' } | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['gadget-approvals', { page }],
    queryFn: () => gadgetApi.pendingApprovals({ page, size: 15 }),
  })

  const requests = data?.content ?? []

  return (
    <AppShell title="Gadget Approvals">
      {reviewing && (
        <ReviewDialog
          requestId={reviewing.id}
          decision={reviewing.decision}
          onClose={() => setReviewing(null)}
        />
      )}

      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Pending Approvals</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {data?.totalElements ?? 0} requests awaiting your decision
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-8 w-32" />
                  </div>
                ))}
              </div>
            ) : !requests.length ? (
              <EmptyState icon={CheckSquare} title="No pending approvals" description="All gadget requests have been reviewed." />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Type</span>
                  <span>Justification</span>
                  <span>Requested By</span>
                  <span>Actions</span>
                </div>
                {requests.map((req) => (
                  <div
                    key={req.id}
                    id={`approval-row-${req.id}`}
                    className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 px-5 py-4 hover:bg-accent/30 transition-colors duration-150"
                  >
                    <Badge variant="secondary">{req.gadgetType.replace('_', ' ')}</Badge>
                    <p className="text-sm text-muted-foreground line-clamp-2">{req.reason}</p>
                    <span className="text-xs text-muted-foreground flex-shrink-0 font-mono">#{req.employeeId.slice(0, 8)}</span>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <Button
                        id={`btn-approve-${req.id}`}
                        size="sm"
                        onClick={() => setReviewing({ id: req.id, decision: 'APPROVE' })}
                      >
                        Approve
                      </Button>
                      <Button
                        id={`btn-reject-${req.id}`}
                        variant="outline"
                        size="sm"
                        onClick={() => setReviewing({ id: req.id, decision: 'REJECT' })}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {(data?.totalPages ?? 0) > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Page {page + 1} of {data?.totalPages}</p>
            <div className="flex gap-2">
              <Button id="prev-approval-btn" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button id="next-approval-btn" variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1) - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
