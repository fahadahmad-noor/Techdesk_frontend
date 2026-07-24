import { useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, Cpu } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { gadgetApi } from '@/api/gadgetApi'
import type { GadgetType, GadgetRequestStatus } from '@/types/gadget'

// Terminal statuses per GadgetRequestStatusMachine.java (empty transition set) — everything
// else can still be cancelled by the requesting employee.
const TERMINAL_STATUSES: GadgetRequestStatus[] = ['REJECTED', 'ASSIGNED', 'CANCELLED']

// Matches GadgetRequestStatus (types/gadget.ts) / GadgetRequestStatusMachine.java exactly —
// previously used statuses (PROCURED, FULFILLED, PENDING_IT_REVIEW) that don't exist, so real
// reachable statuses (REQUESTED, IN_PROCUREMENT, READY_FOR_PICKUP, ASSIGNED) fell through to
// the default gray badge instead of showing progress.
const statusVariantMap: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'secondary'> = {
  REQUESTED: 'default',
  PENDING_MANAGER_APPROVAL: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  IN_PROCUREMENT: 'warning',
  READY_FOR_PICKUP: 'success',
  ASSIGNED: 'success',
  CANCELLED: 'secondary',
}

export function MyGadgetRequestsPage() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ gadgetType: 'LAPTOP' as GadgetType, reason: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['my-gadgets'],
    queryFn: () => gadgetApi.myRequests({ page: 0, size: 20 }),
  })

  const createMutation = useMutation({
    mutationFn: gadgetApi.create,
    onSuccess: () => {
      toast.success('Gadget request submitted')
      setShowForm(false)
      setForm({ gadgetType: 'LAPTOP', reason: '' })
      queryClient.invalidateQueries({ queryKey: ['my-gadgets'] })
    },
    onError: () => toast.error('Failed to submit request'),
  })

  const cancelMutation = useMutation({
    mutationFn: gadgetApi.cancel,
    onSuccess: () => {
      toast.success('Request cancelled')
      queryClient.invalidateQueries({ queryKey: ['my-gadgets'] })
    },
    onError: (err: unknown) => {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr.response?.data?.message ?? 'Failed to cancel request')
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    createMutation.mutate(form)
  }

  const requests = data?.content ?? []

  return (
    <AppShell title="Gadget Requests">
      <div className="max-w-2xl space-y-5 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">My Gadget Requests</h2>
            <p className="text-sm text-muted-foreground">Request hardware or peripherals from IT.</p>
          </div>
          <Button id="btn-new-gadget-request" size="sm" onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" /> New Request
          </Button>
        </div>

        {showForm && (
          <Card className="animate-fade-in">
            <CardHeader><CardTitle>Submit Request</CardTitle></CardHeader>
            <CardContent>
              <form id="create-gadget-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="gadget-type" className="text-xs font-medium text-foreground">Item Type</label>
                  <Select
                    id="gadget-type"
                    value={form.gadgetType}
                    onChange={(e) => setForm((f) => ({ ...f, gadgetType: e.target.value as GadgetType }))}
                  >
                    {(['LAPTOP', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADPHONES', 'PRINTER', 'ROUTER', 'OTHER'] as GadgetType[]).map((g) => (
                      <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="gadget-justification" className="text-xs font-medium text-foreground">
                    Justification <span className="text-destructive">*</span>
                  </label>
                  <Textarea
                    id="gadget-justification"
                    placeholder="Why do you need this item?"
                    rows={3}
                    value={form.reason}
                    onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button id="submit-gadget-btn" type="submit" disabled={createMutation.isPending} size="sm">
                    {createMutation.isPending ? <Spinner size="sm" /> : 'Submit'}
                  </Button>
                  <Button id="cancel-gadget-btn" type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                ))}
              </div>
            ) : !requests.length ? (
              <EmptyState icon={Cpu} title="No requests yet" description="Submit a request using the button above." />
            ) : (
              <div className="divide-y divide-border">
                {requests.map((req) => (
                  <div key={req.id} id={`gadget-row-${req.id}`} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{req.gadgetType.replace('_', ' ')}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{req.reason}</p>
                    </div>
                    <Badge variant={statusVariantMap[req.status] ?? 'secondary'}>
                      {req.status.replace(/_/g, ' ')}
                    </Badge>
                    {!TERMINAL_STATUSES.includes(req.status as GadgetRequestStatus) && (
                      <Button
                        id={`btn-cancel-gadget-${req.id}`}
                        variant="outline"
                        size="sm"
                        disabled={cancelMutation.isPending}
                        onClick={() => cancelMutation.mutate(req.id)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
