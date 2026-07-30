import { useMemo, useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Search, Package, Plus, Pencil, UserPlus, Trash2 } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, ConfirmDialog } from '@/components/ui/dialog'
import { Spinner } from '@/components/Spinner'
import { EmptyState } from '@/components/EmptyState'
import { EmployeePicker } from '@/components/EmployeePicker'
import { assetApi } from '@/api/assetApi'
import type { Asset, AssetStatus } from '@/types/asset'

// Non-ASSIGNED lifecycle statuses an admin edit can move an asset directly between —
// mirrors Asset.changeStatus()'s guard, which blocks touching ASSIGNED either direction
// (that must go through the dedicated assign/return endpoints).
const EDITABLE_STATUSES: AssetStatus[] = ['AVAILABLE', 'UNDER_REPAIR', 'IN_PROCUREMENT', 'LOST', 'DAMAGED', 'RETIRED']

const ASSET_STATUSES: AssetStatus[] = [
  'AVAILABLE', 'ASSIGNED', 'UNDER_REPAIR', 'IN_PROCUREMENT', 'LOST', 'DAMAGED', 'RETIRED',
]

const statusVariantMap: Record<AssetStatus, 'success' | 'info' | 'warning' | 'secondary' | 'destructive'> = {
  AVAILABLE: 'success',
  ASSIGNED: 'info',
  UNDER_REPAIR: 'warning',
  IN_PROCUREMENT: 'warning',
  LOST: 'destructive',
  DAMAGED: 'destructive',
  RETIRED: 'secondary',
}

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

export function AssetLookupPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null)
  const [assigningAsset, setAssigningAsset] = useState<Asset | null>(null)
  const [assignEmployeeId, setAssignEmployeeId] = useState<string | null>(null)
  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['assets', { search, status, page }],
    queryFn: () => assetApi.list({ search: search || undefined, status: status || undefined, page, size: 15 }),
  })

  const { data: categories } = useQuery({
    queryKey: ['asset-categories', 'active'],
    queryFn: assetApi.categories.listActive,
  })

  // Resolve assignee UUIDs to names for the "Assigned To" column, from asset-service's own
  // assignable-users list (same source the picker uses) — no cross-service call.
  const { data: assignableUsers } = useQuery({
    queryKey: ['assignable-users'],
    queryFn: assetApi.assignableUsers,
  })
  const userNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const u of assignableUsers ?? []) {
      map.set(u.id, u.fullName || u.email)
    }
    return map
  }, [assignableUsers])

  const unassignMutation = useMutation({
    mutationFn: assetApi.unassign,
    onSuccess: () => {
      toast.success('Asset returned to pool')
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to return asset')),
  })

  const createMutation = useMutation({
    mutationFn: assetApi.create,
    onSuccess: () => {
      toast.success('Asset added')
      setAddOpen(false)
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to add asset')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof assetApi.update>[1] }) =>
      assetApi.update(id, data),
    onSuccess: () => {
      toast.success('Asset updated')
      setEditingAsset(null)
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to update asset')),
  })

  const assignMutation = useMutation({
    mutationFn: ({ id, employeeId }: { id: string; employeeId: string }) =>
      assetApi.assign(id, { employeeId }),
    onSuccess: () => {
      toast.success('Asset assigned')
      setAssigningAsset(null)
      setAssignEmployeeId(null)
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to assign asset')),
  })

  const deleteMutation = useMutation({
    mutationFn: assetApi.remove,
    onSuccess: () => {
      toast.success('Asset deleted')
      setDeletingAsset(null)
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to delete asset')),
  })

  const handleEdit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    updateMutation.mutate({
      id: editingAsset!.id,
      data: {
        name: String(fd.get('name')),
        category: String(fd.get('category')),
        status: fd.get('status') as AssetStatus,
        purchaseDate: String(fd.get('purchaseDate') || '') || undefined,
        warrantyExpiry: String(fd.get('warrantyExpiry') || '') || undefined,
      },
    })
  }

  const handleAssign = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!assignEmployeeId) {
      toast.error('Select an employee first')
      return
    }
    assignMutation.mutate({ id: assigningAsset!.id, employeeId: assignEmployeeId })
  }

  const handleCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    createMutation.mutate({
      assetTag: String(fd.get('assetTag')),
      name: String(fd.get('name')),
      category: String(fd.get('category')),
      purchaseDate: String(fd.get('purchaseDate') || '') || undefined,
      warrantyExpiry: String(fd.get('warrantyExpiry') || '') || undefined,
    })
  }

  const assets = data?.content ?? []

  return (
    <AppShell title="Asset Lookup">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              id="asset-search-input"
              className="pl-8"
              placeholder="Search by name or asset tag..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setSearch(searchInput); setPage(0) } }}
            />
          </div>
          <Button id="btn-search-assets" variant="outline" size="sm" onClick={() => { setSearch(searchInput); setPage(0) }}>
            Search
          </Button>
          <Select
            id="filter-asset-status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(0) }}
            className="w-44"
          >
            <option value="">All Status</option>
            {ASSET_STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </Select>
          <Button id="btn-add-asset" size="sm" className="ml-auto" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Asset
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            ) : !assets.length ? (
              <EmptyState icon={Package} title="No assets found" description="Try a different filter, or add a new asset." />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[1fr_1fr_auto_1fr_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Name</span>
                  <span>Tag / Category</span>
                  <span>Status</span>
                  <span>Assigned To</span>
                  <span>Action</span>
                </div>
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    id={`asset-row-${asset.id}`}
                    className="grid grid-cols-[1fr_1fr_auto_1fr_auto] items-center gap-4 px-5 py-3.5 hover:bg-accent/30 transition-colors duration-150"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{asset.name}</p>
                      <p className="text-xs text-muted-foreground">{asset.category}</p>
                    </div>
                    <div className="font-mono text-xs text-muted-foreground">
                      <p>{asset.assetTag}</p>
                    </div>
                    <Badge variant={statusVariantMap[asset.status] ?? 'secondary'}>
                      {asset.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {asset.assignedTo
                        ? (userNameById.get(asset.assignedTo) ?? `#${asset.assignedTo.slice(0, 8)}`)
                        : '—'}
                    </span>
                    <div className="flex gap-1">
                      {asset.status === 'ASSIGNED' ? (
                        <Button
                          id={`btn-return-asset-${asset.id}`}
                          variant="outline"
                          size="sm"
                          onClick={() => unassignMutation.mutate(asset.id)}
                          disabled={unassignMutation.isPending}
                        >
                          Return
                        </Button>
                      ) : asset.status === 'AVAILABLE' && (
                        <Button
                          id={`btn-assign-asset-${asset.id}`}
                          variant="outline"
                          size="sm"
                          onClick={() => setAssigningAsset(asset)}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        id={`btn-edit-asset-${asset.id}`}
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingAsset(asset)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        id={`btn-delete-asset-${asset.id}`}
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingAsset(asset)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
              <Button id="asset-prev-btn" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button id="asset-next-btn" variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1) - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Add Asset">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="asset-tag">Asset tag</Label>
            <Input id="asset-tag" name="assetTag" required maxLength={50} placeholder="e.g. AST-042" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asset-name">Name</Label>
            <Input id="asset-name" name="name" required maxLength={100} placeholder="e.g. Dell Latitude 5420" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asset-category">Category</Label>
            <Select id="asset-category" name="category" required defaultValue="">
              <option value="" disabled>Select a category…</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </Select>
            {!categories?.length && (
              <p className="text-xs text-muted-foreground">
                No categories yet — an admin can add one under Organization → Asset Categories.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="asset-purchase-date">Purchase date (optional)</Label>
              <Input id="asset-purchase-date" name="purchaseDate" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asset-warranty">Warranty expiry (optional)</Label>
              <Input id="asset-warranty" name="warrantyExpiry" type="date" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button id="btn-create-asset" type="submit" size="sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? <Spinner size="sm" /> : 'Add Asset'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={!!editingAsset} onClose={() => setEditingAsset(null)} title="Edit Asset">
        {editingAsset && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-asset-name">Name</Label>
              <Input id="edit-asset-name" name="name" required maxLength={100} defaultValue={editingAsset.name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-asset-category">Category</Label>
              <Select id="edit-asset-category" name="category" required defaultValue={editingAsset.category}>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-asset-status">Status</Label>
              <Select
                id="edit-asset-status"
                name="status"
                required
                defaultValue={editingAsset.status === 'ASSIGNED' ? 'AVAILABLE' : editingAsset.status}
              >
                {EDITABLE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </Select>
              {editingAsset.status === 'ASSIGNED' && (
                <p className="text-xs text-muted-foreground">
                  This asset is currently assigned — use "Return" to unassign it instead of editing status directly.
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-asset-purchase-date">Purchase date</Label>
                <Input id="edit-asset-purchase-date" name="purchaseDate" type="date" defaultValue={editingAsset.purchaseDate ?? ''} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-asset-warranty">Warranty expiry</Label>
                <Input id="edit-asset-warranty" name="warrantyExpiry" type="date" defaultValue={editingAsset.warrantyExpiry ?? ''} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingAsset(null)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? <Spinner size="sm" /> : 'Save'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={!!assigningAsset}
        onClose={() => { setAssigningAsset(null); setAssignEmployeeId(null) }}
        title="Assign Asset"
      >
        {assigningAsset && (
          <form onSubmit={handleAssign} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Assigning <span className="text-foreground font-medium">{assigningAsset.name}</span> ({assigningAsset.assetTag})
            </p>
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <EmployeePicker value={assignEmployeeId} onChange={setAssignEmployeeId} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setAssigningAsset(null); setAssignEmployeeId(null) }}>Cancel</Button>
              <Button type="submit" size="sm" disabled={assignMutation.isPending || !assignEmployeeId}>
                {assignMutation.isPending ? <Spinner size="sm" /> : 'Assign'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deletingAsset}
        onClose={() => setDeletingAsset(null)}
        onConfirm={() => deleteMutation.mutate(deletingAsset!.id)}
        title="Delete asset"
        description={`Remove ${deletingAsset?.name ?? 'this asset'} (${deletingAsset?.assetTag ?? ''}) from the inventory? This is a soft delete — it will disappear from listings but its history is retained.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
      />
    </AppShell>
  )
}
