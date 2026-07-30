import { useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Building2, Plus, PauseCircle, PlayCircle } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Dialog, ConfirmDialog } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { Spinner } from '@/components/Spinner'
import { tenantApi } from '@/api/tenantApi'
import type { TenantSummary, TenantStatus, TenantPlan } from '@/types/tenant'

const PLANS: TenantPlan[] = ['BASIC', 'PREMIUM', 'ENTERPRISE']

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

export function TenantsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState<'' | TenantStatus>('')
  const [createOpen, setCreateOpen] = useState(false)
  const [toggling, setToggling] = useState<TenantSummary | null>(null)

  const { data: tenants, isLoading } = useQuery({
    queryKey: ['tenants', { page, status }],
    queryFn: () => tenantApi.list({ page, size: 20, status: status || undefined }),
  })

  const createMutation = useMutation({
    mutationFn: tenantApi.create,
    onSuccess: (t) => {
      toast.success(`${t.companyName} provisioned — welcome email sent to ${t.adminEmail}`)
      setCreateOpen(false)
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to create tenant')),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: TenantStatus }) => tenantApi.updateStatus(id, next),
    onSuccess: (t) => {
      toast.success(`${t.companyName} is now ${t.status}`)
      setToggling(null)
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to update tenant status')),
  })

  const handleCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    createMutation.mutate({
      companyName: String(fd.get('companyName')),
      plan: String(fd.get('plan')) as TenantPlan,
      adminEmail: String(fd.get('adminEmail')),
      adminFirstName: String(fd.get('adminFirstName')),
      adminLastName: String(fd.get('adminLastName')),
    })
  }

  return (
    <AppShell title="Tenants">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center gap-2">
          <Select id="filter-tenant-status" value={status} onChange={(e) => { setStatus(e.target.value as '' | TenantStatus); setPage(0) }} className="w-40">
            <option value="">All statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </Select>
          <div className="ml-auto">
            <Button id="btn-create-tenant" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> New company
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="pt-5">
            {isLoading ? (
              <div className="space-y-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
            ) : !tenants?.content.length ? (
              <EmptyState icon={Building2} title="No tenants" description="Provision the first company to get started." />
            ) : (
              <>
                <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-4 text-[10px] font-medium uppercase tracking-wide text-muted-foreground pb-2 border-b border-border">
                  <span>Company</span><span>Plan</span><span>Status</span><span>Created</span><span></span>
                </div>
                <div className="divide-y divide-border">
                  {tenants.content.map((t) => (
                    <div key={t.id} id={`tenant-row-${t.id}`} className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-4 items-center py-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{t.companyName}</p>
                        <p className="text-[10px] font-mono text-muted-foreground truncate">{t.schemaName}</p>
                      </div>
                      <Badge variant="outline">{t.plan}</Badge>
                      <Badge variant={
                        t.status === 'ACTIVE' ? 'success' : t.status === 'PENDING' ? 'warning' : 'danger'
                      }>{t.status}</Badge>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </span>
                      {t.status === 'PENDING' ? (
                        <span className="text-[10px] text-muted-foreground">Provisioning…</span>
                      ) : (
                        <Button
                          id={`btn-toggle-tenant-${t.id}`}
                          variant="outline" size="sm" className="h-7 text-xs"
                          onClick={() => setToggling(t)}
                        >
                          {t.status === 'ACTIVE'
                            ? <><PauseCircle className="h-3.5 w-3.5" /> Suspend</>
                            : <><PlayCircle className="h-3.5 w-3.5" /> Reactivate</>}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                <Pagination page={tenants} onPageChange={setPage} />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create tenant */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Provision new company"
        description="Creates an isolated schema, runs migrations, and invites the company admin.">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="tenant-name">Company name</Label>
            <Input id="tenant-name" name="companyName" required minLength={2} maxLength={100} placeholder="Acme Corp" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tenant-plan">Plan</Label>
            <Select id="tenant-plan" name="plan" required defaultValue="BASIC">
              {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tenant-admin-first">Admin first name</Label>
              <Input id="tenant-admin-first" name="adminFirstName" required maxLength={50} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tenant-admin-last">Admin last name</Label>
              <Input id="tenant-admin-last" name="adminLastName" required maxLength={50} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tenant-admin-email">Admin email</Label>
            <Input id="tenant-admin-email" name="adminEmail" type="email" required placeholder="admin@acme.com" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button id="btn-provision-tenant" type="submit" size="sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? <Spinner size="sm" /> : 'Provision company'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Suspend / reactivate */}
      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        onConfirm={() => toggling && statusMutation.mutate({
          id: toggling.id,
          next: toggling.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
        })}
        title={toggling?.status === 'ACTIVE' ? 'Suspend tenant' : 'Reactivate tenant'}
        description={
          toggling?.status === 'ACTIVE'
            ? `All users of ${toggling?.companyName} will immediately lose access until reactivated.`
            : `${toggling?.companyName} users will regain access.`
        }
        confirmLabel={toggling?.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
        destructive={toggling?.status === 'ACTIVE'}
        loading={statusMutation.isPending}
      />
    </AppShell>
  )
}
