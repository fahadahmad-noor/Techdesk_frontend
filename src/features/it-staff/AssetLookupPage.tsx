import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Search, Package, UserCheck } from 'lucide-react'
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
import type { Asset, AssetStatus } from '@/types/asset'

const statusVariantMap: Record<AssetStatus, 'success' | 'info' | 'warning' | 'secondary'> = {
  AVAILABLE: 'success',
  ASSIGNED: 'info' as 'success',
  UNDER_MAINTENANCE: 'warning',
  RETIRED: 'secondary',
}

export function AssetLookupPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [searchInput, setSearchInput] = useState('')

  // Assign Asset state
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['assets', { search, status, page }],
    queryFn: () => assetApi.list({ search: search || undefined, status: status || undefined, page, size: 15 }),
  })

  // Fetch users for assignment dropdown
  const { data: usersData, isLoading: isLoadingUsers } = useQuery({
    queryKey: ['users-for-assignment'],
    queryFn: () => userApi.list({ size: 100 }),
  })

  const users = usersData?.content ?? []

  const getUserDisplayName = (userId?: string | null) => {
    if (!userId) return '—'
    const found = users.find((u) => u.id === userId)
    if (found) {
      return found.firstName || found.lastName ? `${found.firstName} ${found.lastName}` : found.email
    }
    return userId
  }

  const assignMutation = useMutation({
    mutationFn: ({ assetId, employeeId }: { assetId: string; employeeId: string }) =>
      assetApi.assign(assetId, { employeeId }),
    onSuccess: () => {
      toast.success('Asset assigned successfully')
      setSelectedAsset(null)
      setSelectedEmployeeId('')
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to assign asset')
    },
  })

  const unassignMutation = useMutation({
    mutationFn: assetApi.unassign,
    onSuccess: () => {
      toast.success('Asset returned to available pool')
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to return asset')
    },
  })

  const assets = data?.content ?? []

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAsset || !selectedEmployeeId) {
      toast.error('Please select an employee')
      return
    }
    assignMutation.mutate({ assetId: selectedAsset.id, employeeId: selectedEmployeeId })
  }

  return (
    <AppShell title="Asset Lookup">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              id="asset-search-input"
              className="pl-8"
              placeholder="Search by name, serial, or tag..."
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
            className="w-40"
          >
            <option value="">All Status</option>
            {(['AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE', 'RETIRED'] as AssetStatus[]).map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </Select>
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
              <EmptyState icon={Package} title="No assets found" description="Try a different search or filter." />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[1fr_1fr_auto_1fr_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Name</span>
                  <span>Serial / Tag</span>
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
                      <p>{asset.serialNumber ?? '—'}</p>
                      <p>{asset.assetTag}</p>
                    </div>
                    <Badge variant={statusVariantMap[asset.status] ?? 'secondary'}>
                      {asset.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-xs font-medium text-foreground">{getUserDisplayName(asset.assignedTo)}</span>
                    <div className="flex gap-2">
                      {asset.status === 'AVAILABLE' && (
                        <Button
                          id={`btn-assign-asset-${asset.id}`}
                          size="sm"
                          onClick={() => {
                            setSelectedAsset(asset)
                            setSelectedEmployeeId('')
                          }}
                        >
                          <UserCheck className="h-3.5 w-3.5 mr-1" />
                          Assign
                        </Button>
                      )}
                      {asset.status === 'ASSIGNED' && (
                        <Button
                          id={`btn-return-asset-${asset.id}`}
                          variant="outline"
                          size="sm"
                          onClick={() => unassignMutation.mutate(asset.id)}
                          disabled={unassignMutation.isPending}
                        >
                          Return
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
              <Button id="asset-prev-btn" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button id="asset-next-btn" variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1) - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}

        {/* Assign Asset Modal */}
        <Dialog
          open={!!selectedAsset}
          onClose={() => setSelectedAsset(null)}
          title={`Assign Asset: ${selectedAsset?.name}`}
          description={`Asset Tag: ${selectedAsset?.assetTag} (${selectedAsset?.category})`}
        >
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1.5">
                Select Employee
              </label>
              {isLoadingUsers ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select
                  id="select-assign-user"
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full"
                >
                  <option value="">-- Choose Employee --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.firstName || u.lastName ? `${u.firstName} ${u.lastName} (${u.email})` : u.email} [{u.role}]
                    </option>
                  ))}
                </Select>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedAsset(null)}
                disabled={assignMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={assignMutation.isPending || !selectedEmployeeId}
              >
                {assignMutation.isPending ? 'Assigning...' : 'Confirm Assignment'}
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  )
}

