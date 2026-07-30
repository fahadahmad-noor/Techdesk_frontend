import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Building2, CheckCircle2, PauseCircle, Crown } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { tenantApi } from '@/api/tenantApi'

function StatCard({ title, value, icon: Icon, loading }: {
  title: string; value?: number; icon: React.ElementType; loading: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs text-muted-foreground font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-16" /> : (
          <p className="text-2xl font-bold text-foreground tabular-nums">{value ?? 0}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function SuperAdminDashboard() {
  const { data: all, isLoading } = useQuery({
    queryKey: ['tenants', { page: 0, dashboard: true }],
    queryFn: () => tenantApi.list({ page: 0, size: 10 }),
  })
  const { data: active, isLoading: aLoading } = useQuery({
    queryKey: ['tenants', { status: 'ACTIVE', count: true }],
    queryFn: () => tenantApi.list({ page: 0, size: 1, status: 'ACTIVE' }),
  })
  const { data: suspended, isLoading: sLoading } = useQuery({
    queryKey: ['tenants', { status: 'SUSPENDED', count: true }],
    queryFn: () => tenantApi.list({ page: 0, size: 1, status: 'SUSPENDED' }),
  })
  const { data: pending, isLoading: pLoading } = useQuery({
    queryKey: ['tenants', { status: 'PENDING', count: true }],
    queryFn: () => tenantApi.list({ page: 0, size: 1, status: 'PENDING' }),
  })

  return (
    <AppShell title="Super Admin">
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Companies" value={all?.totalElements} icon={Building2} loading={isLoading} />
          <StatCard title="Active" value={active?.totalElements} icon={CheckCircle2} loading={aLoading} />
          <StatCard title="Pending" value={pending?.totalElements} icon={Building2} loading={pLoading} />
          <StatCard title="Suspended" value={suspended?.totalElements} icon={PauseCircle} loading={sLoading} />
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-muted-foreground" /> Recent Tenants
            </CardTitle>
            <Button asChild variant="ghost" size="sm"><Link to="/super-admin/tenants">Manage all</Link></Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : !all?.content.length ? (
              <p className="text-sm text-muted-foreground">No tenants provisioned yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {all.content.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2.5 gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{t.companyName}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{t.schemaName}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="outline">{t.plan}</Badge>
                      <Badge variant={
                        t.status === 'ACTIVE' ? 'success' : t.status === 'PENDING' ? 'warning' : 'danger'
                      }>{t.status}</Badge>
                    </div>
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
