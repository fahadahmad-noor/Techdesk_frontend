import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Cpu, RotateCw, PackageCheck } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { gadgetApi } from '@/api/gadgetApi'
import { useAuth } from '@/auth/AuthContext'

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

// Fulfillment queue for gadget requests already approved — closes the gap where IN_PROCUREMENT
// requests could only be retried by the backend's scheduled sweep (no manual UI trigger), and
// READY_FOR_PICKUP requests had no "handed over to employee" action anywhere in the app.
export function GadgetFulfillmentPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  // Permission split by design (GadgetPermissionEvaluator): retry-procurement needs
  // GADGET_REQUEST_APPROVE (IT_MANAGER/COMPANY_ADMIN/SUPER_ADMIN), assign needs
  // GADGET_REQUEST_ASSIGN (IT_STAFF/COMPANY_ADMIN/SUPER_ADMIN) — neither role has both alone.
  const canRetry = user?.role === 'IT_MANAGER' || user?.role === 'COMPANY_ADMIN' || user?.role === 'SUPER_ADMIN'
  const canAssign = user?.role === 'IT_STAFF' || user?.role === 'COMPANY_ADMIN' || user?.role === 'SUPER_ADMIN'
  const [status, setStatus] = useState<'IN_PROCUREMENT' | 'READY_FOR_PICKUP'>('IN_PROCUREMENT')
  const [page, setPage] = useState(0)

  const { data, isLoading } = useQuery({
    queryKey: ['gadget-fulfillment', { status, page }],
    queryFn: () => gadgetApi.list({ status, page, size: 15 }),
  })

  const retryMutation = useMutation({
    mutationFn: gadgetApi.retryProcurement,
    onSuccess: (updated) => {
      if (updated.status === 'IN_PROCUREMENT') {
        toast.info('Still no stock available — request remains in procurement.')
      } else {
        toast.success('Asset became available — request moved to Ready for Pickup')
      }
      queryClient.invalidateQueries({ queryKey: ['gadget-fulfillment'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Retry failed')),
  })

  const assignMutation = useMutation({
    mutationFn: gadgetApi.assign,
    onSuccess: () => {
      toast.success('Marked as handed over to employee')
      queryClient.invalidateQueries({ queryKey: ['gadget-fulfillment'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to mark as assigned')),
  })

  const requests = data?.content ?? []

  return (
    <AppShell title="Gadget Fulfillment">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Gadget Fulfillment</h2>
            <p className="text-sm text-muted-foreground">
              Approved requests waiting on procurement or physical handover.
            </p>
          </div>
          <Select
            id="filter-fulfillment-status"
            value={status}
            onChange={(e) => { setStatus(e.target.value as typeof status); setPage(0) }}
            className="w-52"
          >
            <option value="IN_PROCUREMENT">In Procurement</option>
            <option value="READY_FOR_PICKUP">Ready for Pickup</option>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-8 w-32" />
                  </div>
                ))}
              </div>
            ) : !requests.length ? (
              <EmptyState icon={Cpu} title="Nothing here" description="No requests currently in this state." />
            ) : (
              <div className="divide-y divide-border">
                {requests.map((req) => (
                  <div key={req.id} id={`fulfillment-row-${req.id}`} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{req.gadgetType.replace('_', ' ')}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{req.reason}</p>
                    </div>
                    <Badge variant="outline" className="font-mono">#{req.employeeId.slice(0, 8)}</Badge>
                    {status === 'IN_PROCUREMENT' && canRetry && (
                      <Button
                        id={`btn-retry-${req.id}`}
                        variant="outline"
                        size="sm"
                        disabled={retryMutation.isPending}
                        onClick={() => retryMutation.mutate(req.id)}
                      >
                        <RotateCw className="h-3.5 w-3.5" /> Retry
                      </Button>
                    )}
                    {status === 'READY_FOR_PICKUP' && canAssign && (
                      <Button
                        id={`btn-assign-${req.id}`}
                        size="sm"
                        disabled={assignMutation.isPending}
                        onClick={() => assignMutation.mutate(req.id)}
                      >
                        <PackageCheck className="h-3.5 w-3.5" /> Mark Handed Over
                      </Button>
                    )}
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
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1) - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
