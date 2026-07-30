import { useQuery } from '@tanstack/react-query'
import { Package } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { assetApi } from '@/api/assetApi'

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

// Employee-facing view of equipment currently assigned to them. Backs the roadmap's
// "the item now appears in the employee's My Assets section" step — previously there was no
// way for an employee to see assets assigned to them anywhere in the app.
export function MyAssetsPage() {
  const { data: assets, isLoading } = useQuery({
    queryKey: ['my-assets'],
    queryFn: assetApi.mine,
  })

  return (
    <AppShell title="My Assets">
      <div className="max-w-3xl space-y-4 animate-fade-in">
        <div>
          <h2 className="text-lg font-semibold text-foreground">My Assets</h2>
          <p className="text-sm text-muted-foreground">Equipment currently assigned to you by IT.</p>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            ) : !assets?.length ? (
              <EmptyState icon={Package} title="No assets assigned" description="When IT assigns you equipment, it will appear here." />
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-4 px-5 py-2.5 text-xs font-medium text-muted-foreground border-b border-border">
                  <span>Name</span>
                  <span>Tag / Category</span>
                  <span>Warranty</span>
                </div>
                {assets.map((asset) => (
                  <div key={asset.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-4 px-5 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-foreground">{asset.name}</p>
                      <Badge variant="info" className="mt-1">{asset.status.replace('_', ' ')}</Badge>
                    </div>
                    <div className="font-mono text-xs text-muted-foreground">
                      <p>{asset.assetTag}</p>
                      <p>{asset.category}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(asset.warrantyExpiry)}</span>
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
