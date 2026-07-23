import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, Search, Package, UserCheck, RotateCcw, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Dialog } from '@/components/ui/dialog'
import { assetApi } from '@/api/assetApi'
import { userApi } from '@/api/userApi'
import type { Asset, AssetStatus, CreateAssetRequest } from '@/types/asset'

const CATEGORIES = ['LAPTOP', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADPHONES', 'PRINTER', 'ROUTER', 'OTHER'] as const
const STATUSES: AssetStatus[] = ['AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE', 'RETIRED']

const statusVariantMap: Record<AssetStatus, 'success' | 'info' | 'warning' | 'secondary'> = {
  AVAILABLE: 'success',
  ASSIGNED: 'info' as 'success',
  UNDER_MAINTENANCE: 'warning',
  RETIRED: 'secondary',
}

interface AddAssetModalProps { onClose: () => void }

function AddAssetModal({ onClose }: AddAssetModalProps) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CreateAssetRequest>({
    assetTag: '',
    name: '',
    serialNumber: '',
    category: 'LAPTOP',
    purchaseDate: undefined,
    warrantyExpiryDate: undefined,
  })

  const createMutation = useMutation({
    mutationFn: () => assetApi.create(form),
    onSuccess: () => {
      toast.success('Asset added to inventory')
      queryClient.invalidateQueries({ queryKey: ['assets-inventory'] })
      onClose()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to create asset'),
  })

  const set = (field: keyof CreateAssetRequest) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value || undefined }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.assetTag.trim() || !form.name.trim()) {
      toast.error('Asset tag and name are required')
      return
    }
    createMutation.mutate()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Add New Asset</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Register an asset to your inventory</p>
          </div>
          <Button id="close-add-asset-modal" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Asset Tag *</label>
              <Input id="input-asset-tag" placeholder="e.g. LPTP-001" value={form.assetTag} onChange={set('assetTag')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Category *</label>
              <Select id="select-asset-category" value={form.category} onChange={set('category')} className="w-full">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Asset Name *</label>
            <Input id="input-asset-name" placeholder="e.g. Dell XPS 15 Laptop" value={form.name} onChange={set('name')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Purchase Date</label>
              <Input id="input-purchase-date" type="date" onChange={set('purchaseDate')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Warranty Expiry</label>
              <Input id="input-warranty-expiry" type="date" onChange={set('warrantyExpiryDate')} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button id="cancel-add-asset-btn" type="button" variant="outline" size="sm" onClick={onClose} disabled={createMutation.isPending}>Cancel</Button>
            <Button id="submit-add-asset-btn" type="submit" size="sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Adding...' : 'Add Asset'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface AssignModalProps { asset: Asset; onClose: () => void }

function AssignModal({ asset, onClose }: AssignModalProps) {
  const queryClient = useQueryClient()
  const [employeeId, setEmployeeId] = useState('')
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['users-for-assignment'],
    queryFn: () => userApi.list({ size: 100 }),
  })
  const users = usersData?.content ?? []
  const assignMutation = useMutation({
    mutationFn: () => assetApi.assign(asset.id, { employeeId }),
    onSuccess: () => {
      toast.success('Asset assigned successfully')
      queryClient.invalidateQueries({ queryKey: ['assets-inventory'] })
      onClose()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to assign asset'),
  })
  return (
    <Dialog open onClose={onClose} title={`Assign: ${asset.name}`} description={`Tag: ${asset.assetTag} · ${asset.category}`}>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Select Employee</label>
          {usersLoading ? <Skeleton className="h-10 w-full" /> : (
            <Select id="select-assign-employee" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="w-full">
              <option value="">-- Choose Employee --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName || u.lastName ? `${u.firstName} ${u.lastName} (${u.email})` : u.email} [{u.role}]
                </option>
              ))}
            </Select>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button id="cancel-assign-btn" variant="outline" size="sm" onClick={onClose} disabled={assignMutation.isPending}>Cancel</Button>
          <Button id="confirm-assign-btn" size="sm" disabled={!employeeId || assignMutation.isPending} onClick={() => assignMutation.mutate()}>
            {assignMutation.isPending ? 'Assigning...' : 'Confirm Assignment'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export function AssetInventoryPage() {
  const queryClient = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [assignAsset, setAssignAsset] = useState<Asset | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [page, setPage] = useState(0)

  const { data, isLoading } = useQuery({
    queryKey: ['assets-inventory', { search, statusFilter, categoryFilter, page }],
    queryFn: () => assetApi.list({ search: search || undefined, status: statusFilter || undefined, category: categoryFilter || undefined, page, size: 15 }),
  })

  const unassignMutation = useMutation({
    mutationFn: assetApi.unassign,
    onSuccess: () => {
      toast.success('Asset returned to pool')
      queryClient.invalidateQueries({ queryKey: ['assets-inventory'] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to return asset'),
  })

  const assets = data?.content ?? []
  const handleSearch = () => { setSearch(searchInput); setPage(0) }

  return (
    <AppShell title="Asset Inventory">
      {showAdd && <AddAssetModal onClose={() => setShowAdd(false)} />}
      {assignAsset && <AssignModal asset={assignAsset} onClose={() => setAssignAsset(null)} />}
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Inventory</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{data?.totalElements ?? 0} assets in your organisation</p>
          </div>
          <Button id="btn-add-asset" size="sm" onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-1.5" />Add Asset
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input id="asset-inventory-search" className="pl-8" placeholder="Search by name or tag..." value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleSearch() }} />
          </div>
          <Button id="btn-search-inventory" variant="outline" size="sm" onClick={handleSearch}>Search</Button>
          <Select id="filter-inventory-status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }} className="w-40">
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </Select>
          <Select id="filter-inventory-category" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(0) }} className="w-40">
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </Select>
        </div>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1,2,3,4].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 w-1/4" /><Skeleton className="h-4 w-1/6" /><Skeleton className="h-5 w-20" /><Skeleton className="h-5 w-20" /><Skeleton className="h-4 w-24 ml-auto" />
                  </div>
                ))}
              </div>
            ) : !assets.length ? (
              <EmptyState icon={Package} title="No assets found" description={search || statusFilter || categoryFilter ? 'Try adjusting your filters.' : 'Click "Add Asset" to register your first asset.'} />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[2fr_1fr_auto_auto_1fr_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Name</span><span>Tag</span><span>Category</span><span>Status</span><span>Assigned To</span><span>Actions</span>
                </div>
                {assets.map((asset) => (
                  <div key={asset.id} id={`inventory-row-${asset.id}`} className="grid grid-cols-[2fr_1fr_auto_auto_1fr_auto] items-center gap-4 px-5 py-3.5 hover:bg-accent/30 transition-colors duration-150">
                    <div>
                      <p className="text-sm font-medium text-foreground">{asset.name}</p>
                      {asset.serialNumber && <p className="text-xs text-muted-foreground font-mono">{asset.serialNumber}</p>}
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">{asset.assetTag}</span>
                    <Badge variant="secondary" className="text-xs">{asset.category.replace('_', ' ')}</Badge>
                    <Badge variant={statusVariantMap[asset.status] ?? 'secondary'}>{asset.status.replace('_', ' ')}</Badge>
                    <span className="text-xs text-muted-foreground truncate">
                      {asset.assignedTo ? <span className="font-mono">#{asset.assignedTo.slice(0, 8)}</span> : '—'}
                    </span>
                    <div className="flex gap-1.5">
                      {asset.status === 'AVAILABLE' && (
                        <Button id={`btn-assign-${asset.id}`} size="sm" onClick={() => setAssignAsset(asset)}>
                          <UserCheck className="h-3.5 w-3.5 mr-1" />Assign
                        </Button>
                      )}
                      {asset.status === 'ASSIGNED' && (
                        <Button id={`btn-return-${asset.id}`} variant="outline" size="sm" onClick={() => unassignMutation.mutate(asset.id)} disabled={unassignMutation.isPending}>
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />Return
                        </Button>
                      )}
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
              <Button id="asset-inv-prev-btn" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button id="asset-inv-next-btn" variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1) - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}




