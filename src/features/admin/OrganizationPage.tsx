import { useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Building2, FolderTree, Plus, Boxes, ListTree } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog } from '@/components/ui/dialog'
import { Tabs } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { userApi } from '@/api/userApi'
import { categoryApi } from '@/api/categoryApi'
import { assetApi } from '@/api/assetApi'
import type { Category } from '@/types/category'
import type { Priority } from '@/types/ticket'

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

const RULE_PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

// Priority rules for a single category — kept as its own component so its rules query
// only fires while the dialog for that category is actually open.
function PriorityRulesDialog({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const queryClient = useQueryClient()

  const { data: rules, isLoading } = useQuery({
    queryKey: ['priority-rules', category?.id],
    queryFn: () => categoryApi.listPriorityRules(category!.id),
    enabled: !!category,
  })

  const addMutation = useMutation({
    mutationFn: (data: { keywords?: string; reporterDept?: string; resultPriority: Priority; weight: number }) =>
      categoryApi.addPriorityRule(category!.id, data),
    onSuccess: () => {
      toast.success('Priority rule added')
      queryClient.invalidateQueries({ queryKey: ['priority-rules', category?.id] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to add priority rule')),
  })

  const deactivateMutation = useMutation({
    mutationFn: (ruleId: string) => categoryApi.deactivatePriorityRule(category!.id, ruleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['priority-rules', category?.id] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to deactivate rule')),
  })

  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    addMutation.mutate({
      keywords: String(fd.get('keywords') || '') || undefined,
      reporterDept: String(fd.get('reporterDept') || '') || undefined,
      resultPriority: fd.get('resultPriority') as Priority,
      weight: Number(fd.get('weight')),
    })
    e.currentTarget.reset()
  }

  return (
    <Dialog
      open={!!category}
      onClose={onClose}
      title={category ? `Priority rules — ${category.name}` : 'Priority rules'}
      className="max-w-2xl"
    >
      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-2">{[1, 2].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : !rules?.length ? (
          <p className="text-sm text-muted-foreground">
            No rules yet — this category always falls back to MEDIUM (or AI triage, if enabled).
          </p>
        ) : (
          <div className="divide-y divide-border rounded-md border border-border">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={r.isActive ? 'default' : 'secondary'}>{r.resultPriority}</Badge>
                    <span className="text-xs text-muted-foreground">weight {r.weight}</span>
                    {!r.isActive && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {r.keywords.length ? `keywords: ${r.keywords.join(', ')}` : 'keywords: any'}
                    {' · '}
                    {r.reporterDept ? `dept: ${r.reporterDept}` : 'dept: any'}
                  </p>
                </div>
                {r.isActive && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={deactivateMutation.isPending}
                    onClick={() => deactivateMutation.mutate(r.id)}
                  >
                    Deactivate
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAdd} className="space-y-3 border-t border-border pt-4">
          <p className="text-xs font-medium text-foreground">New rule</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="rule-keywords">Keywords (comma-separated, optional)</Label>
              <Input id="rule-keywords" name="keywords" placeholder="e.g. breach, ransomware, hack" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-dept">Department (optional)</Label>
              <Input id="rule-dept" name="reporterDept" placeholder="e.g. Finance" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-priority">Result priority</Label>
              <Select id="rule-priority" name="resultPriority" defaultValue="MEDIUM">
                {RULE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-weight">Weight</Label>
              <Input id="rule-weight" name="weight" type="number" min={1} defaultValue={10} required />
            </div>
          </div>
          <div className="flex justify-end">
            <Button id="btn-add-priority-rule" type="submit" size="sm" disabled={addMutation.isPending || !category}>
              {addMutation.isPending ? <Spinner size="sm" /> : 'Add rule'}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  )
}

export function OrganizationPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState('departments')
  const [deptOpen, setDeptOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [assetCatOpen, setAssetCatOpen] = useState(false)
  const [rulesCategory, setRulesCategory] = useState<Category | null>(null)

  const { data: departments, isLoading: dLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: userApi.listDepartments,
  })
  const { data: categories, isLoading: cLoading } = useQuery({
    queryKey: ['ticket-categories', { page: 0 }],
    queryFn: () => categoryApi.list({ page: 0, size: 100 }),
  })
  const { data: assetCategories, isLoading: acLoading } = useQuery({
    queryKey: ['asset-categories', 'all'],
    queryFn: assetApi.categories.listAll,
    enabled: tab === 'assetCategories',
  })

  const deptMutation = useMutation({
    mutationFn: userApi.createDepartment,
    onSuccess: () => {
      toast.success('Department created')
      setDeptOpen(false)
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to create department')),
  })

  const catMutation = useMutation({
    mutationFn: categoryApi.create,
    onSuccess: () => {
      toast.success('Category created')
      setCatOpen(false)
      queryClient.invalidateQueries({ queryKey: ['ticket-categories'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to create category')),
  })

  const assetCatMutation = useMutation({
    mutationFn: assetApi.categories.create,
    onSuccess: () => {
      toast.success('Asset category created')
      setAssetCatOpen(false)
      queryClient.invalidateQueries({ queryKey: ['asset-categories'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to create asset category')),
  })

  const assetCatToggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      active ? assetApi.categories.deactivate(id) : assetApi.categories.activate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-categories'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to update asset category')),
  })

  const handleDept = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    deptMutation.mutate(String(new FormData(e.currentTarget).get('name')))
  }

  const handleCat = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    catMutation.mutate({
      name: String(fd.get('name')),
      description: String(fd.get('description')) || undefined,
      requiredSkill: String(fd.get('requiredSkill')) || undefined,
    })
  }

  const handleAssetCat = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    assetCatMutation.mutate({ name: String(fd.get('name')).toUpperCase() })
  }

  return (
    <AppShell title="Organization">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <Tabs
            tabs={[
              { value: 'departments', label: 'Departments' },
              { value: 'categories', label: 'Ticket Categories' },
              { value: 'assetCategories', label: 'Asset Categories' },
            ]}
            value={tab}
            onChange={setTab}
          />
          <Button
            id="btn-org-add"
            size="sm"
            onClick={() => {
              if (tab === 'departments') setDeptOpen(true)
              else if (tab === 'categories') setCatOpen(true)
              else setAssetCatOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            {tab === 'departments' ? 'New department' : tab === 'categories' ? 'New category' : 'New asset category'}
          </Button>
        </div>

        {tab === 'departments' ? (
          <Card>
            <CardContent className="pt-5">
              {dLoading ? (
                <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
              ) : !departments?.length ? (
                <EmptyState icon={Building2} title="No departments yet" description="Departments group users and drive priority rules." />
              ) : (
                <div className="divide-y divide-border">
                  {departments.map((d) => (
                    <div key={d.id} className="flex items-center gap-3 py-2.5">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">{d.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ) : tab === 'categories' ? (
          <Card>
            <CardContent className="pt-5">
              {cLoading ? (
                <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
              ) : !categories?.content.length ? (
                <EmptyState icon={FolderTree} title="No ticket categories" description="Categories drive SLA policies and auto-assignment." />
              ) : (
                <div className="divide-y divide-border">
                  {categories.content.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-2.5 gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-foreground">{c.name}</p>
                        {c.description && <p className="text-xs text-muted-foreground truncate">{c.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {c.requiredSkill && (
                          <span className="text-[10px] font-medium text-muted-foreground bg-muted rounded px-1.5 py-0.5">
                            skill: {c.requiredSkill}
                          </span>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setRulesCategory(c)}>
                          <ListTree className="h-3.5 w-3.5" />
                          Priority rules
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-5">
              {acLoading ? (
                <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
              ) : !assetCategories?.length ? (
                <EmptyState icon={Boxes} title="No asset categories yet" description="Asset categories drive the Add Asset dropdown in Asset Lookup." />
              ) : (
                <div className="divide-y divide-border">
                  {assetCategories.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-2.5 gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm text-foreground">{c.name}</span>
                        {!c.active && <Badge variant="secondary">Inactive</Badge>}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={assetCatToggleMutation.isPending}
                        onClick={() => assetCatToggleMutation.mutate({ id: c.id, active: c.active })}
                      >
                        {c.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={deptOpen} onClose={() => setDeptOpen(false)} title="New department">
        <form onSubmit={handleDept} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="dept-name">Name</Label>
            <Input id="dept-name" name="name" required maxLength={100} placeholder="e.g. Finance" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDeptOpen(false)}>Cancel</Button>
            <Button id="btn-create-dept" type="submit" size="sm" disabled={deptMutation.isPending}>
              {deptMutation.isPending ? <Spinner size="sm" /> : 'Create'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={catOpen} onClose={() => setCatOpen(false)} title="New ticket category">
        <form onSubmit={handleCat} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Name</Label>
            <Input id="cat-name" name="name" required maxLength={100} placeholder="e.g. Network" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-desc">Description (optional)</Label>
            <Input id="cat-desc" name="description" maxLength={500} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-skill">Required skill (optional)</Label>
            <Input id="cat-skill" name="requiredSkill" maxLength={50} placeholder="e.g. networking" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCatOpen(false)}>Cancel</Button>
            <Button id="btn-create-cat" type="submit" size="sm" disabled={catMutation.isPending}>
              {catMutation.isPending ? <Spinner size="sm" /> : 'Create'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={assetCatOpen} onClose={() => setAssetCatOpen(false)} title="New asset category">
        <form onSubmit={handleAssetCat} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="asset-cat-name">Name</Label>
            <Input
              id="asset-cat-name"
              name="name"
              required
              maxLength={50}
              pattern="[A-Za-z0-9_ ]+"
              placeholder="e.g. TABLET"
            />
            <p className="text-xs text-muted-foreground">Letters, digits, and underscores — stored uppercase.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAssetCatOpen(false)}>Cancel</Button>
            <Button id="btn-create-asset-cat" type="submit" size="sm" disabled={assetCatMutation.isPending}>
              {assetCatMutation.isPending ? <Spinner size="sm" /> : 'Create'}
            </Button>
          </div>
        </form>
      </Dialog>

      <PriorityRulesDialog category={rulesCategory} onClose={() => setRulesCategory(null)} />
    </AppShell>
  )
}
