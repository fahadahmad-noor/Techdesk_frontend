import { useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Building2, FolderTree, Plus } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog } from '@/components/ui/dialog'
import { Tabs } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { userApi } from '@/api/userApi'
import { categoryApi } from '@/api/categoryApi'

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

export function OrganizationPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState('departments')
  const [deptOpen, setDeptOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)

  const { data: departments, isLoading: dLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: userApi.listDepartments,
  })
  const { data: categories, isLoading: cLoading } = useQuery({
    queryKey: ['ticket-categories', { page: 0 }],
    queryFn: () => categoryApi.list({ page: 0, size: 100 }),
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

  return (
    <AppShell title="Organization">
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <Tabs
            tabs={[
              { value: 'departments', label: 'Departments' },
              { value: 'categories', label: 'Ticket Categories' },
            ]}
            value={tab}
            onChange={setTab}
          />
          <Button
            id="btn-org-add"
            size="sm"
            onClick={() => (tab === 'departments' ? setDeptOpen(true) : setCatOpen(true))}
          >
            <Plus className="h-4 w-4" />
            {tab === 'departments' ? 'New department' : 'New category'}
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
        ) : (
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
                      {c.requiredSkill && (
                        <span className="text-[10px] font-medium text-muted-foreground bg-muted rounded px-1.5 py-0.5 flex-shrink-0">
                          skill: {c.requiredSkill}
                        </span>
                      )}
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
    </AppShell>
  )
}
