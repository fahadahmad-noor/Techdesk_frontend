import { useEffect, useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Timer, Plus, Trash2, CalendarOff } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, ConfirmDialog } from '@/components/ui/dialog'
import { Tabs } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { PriorityBadge } from '@/components/PriorityBadge'
import { slaApi } from '@/api/slaApi'
import { categoryApi } from '@/api/categoryApi'
import { useAuth } from '@/auth/AuthContext'
import type { Priority } from '@/types/ticket'
import type { SlaPolicy, WorkingHours, DayOfWeek } from '@/types/sla'

const PRIORITIES: Priority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const DAYS: DayOfWeek[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

const DEFAULT_HOURS: WorkingHours[] = DAYS.map((d) => ({
  dayOfWeek: d,
  startTime: '09:00',
  endTime: '18:00',
  isWorkingDay: d !== 'SAT' && d !== 'SUN',
}))

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

/* ------------------------------- Policies tab ------------------------------ */

function PoliciesTab() {
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState<SlaPolicy | null>(null)

  const { data: policies, isLoading } = useQuery({ queryKey: ['sla-policies'], queryFn: () => slaApi.listPolicies() })
  const { data: categories } = useQuery({
    queryKey: ['ticket-categories', { page: 0 }],
    queryFn: () => categoryApi.list({ page: 0, size: 100 }),
  })

  const categoryName = (id: string) =>
    categories?.content.find((c) => c.id === id)?.name ?? id.slice(0, 8)

  const upsertMutation = useMutation({
    mutationFn: slaApi.upsertPolicy,
    onSuccess: () => {
      toast.success('SLA policy saved')
      setDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['sla-policies'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to save policy')),
  })

  const deleteMutation = useMutation({
    mutationFn: slaApi.deletePolicy,
    onSuccess: () => {
      toast.success('Policy removed')
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ['sla-policies'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to delete policy')),
  })

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    upsertMutation.mutate({
      categoryId: String(fd.get('categoryId')),
      priority: String(fd.get('priority')) as Priority,
      responseTimeHours: Number(fd.get('responseTimeHours')),
      resolutionTimeHours: Number(fd.get('resolutionTimeHours')),
    })
  }

  // Group policies by category for a scannable layout
  const grouped = (policies ?? []).reduce<Record<string, SlaPolicy[]>>((acc, p) => {
    ;(acc[p.categoryId] ??= []).push(p)
    return acc
  }, {})

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button id="btn-add-policy" size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" /> Add policy
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : !policies?.length ? (
        <EmptyState
          icon={Timer}
          title="No SLA policies configured"
          description="Set target response and resolution times per category and priority. Tickets created without a matching policy carry no SLA."
        />
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([catId, pols]) => (
            <Card key={catId}>
              <CardHeader><CardTitle>{categoryName(catId)}</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-x-6 text-[10px] font-medium uppercase tracking-wide text-muted-foreground pb-2 border-b border-border">
                  <span>Priority</span><span>First response</span><span>Resolution</span><span></span>
                </div>
                <div className="divide-y divide-border">
                  {[...pols]
                    .sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority))
                    .map((p) => (
                      <div key={p.id} className="grid grid-cols-[auto_1fr_1fr_auto] gap-x-6 items-center py-2">
                        <PriorityBadge priority={p.priority} />
                        <span className="text-xs text-foreground tabular-nums">{p.responseTimeHours}h</span>
                        <span className="text-xs text-foreground tabular-nums">{p.resolutionTimeHours}h</span>
                        <Button
                          id={`btn-del-policy-${p.id}`}
                          variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          aria-label="Delete policy"
                          onClick={() => setDeleting(p)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="SLA policy" description="Saving an existing category + priority pair overwrites it.">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="policy-category">Category</Label>
            <Select id="policy-category" name="categoryId" required defaultValue="">
              <option value="" disabled>Select a category…</option>
              {(categories?.content ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="policy-priority">Priority</Label>
            <Select id="policy-priority" name="priority" required defaultValue="CRITICAL">
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="policy-response">First response (hours)</Label>
              <Input id="policy-response" name="responseTimeHours" type="number" min={1} required defaultValue={1} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="policy-resolution">Resolution (hours)</Label>
              <Input id="policy-resolution" name="resolutionTimeHours" type="number" min={1} required defaultValue={4} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button id="btn-save-policy" type="submit" size="sm" disabled={upsertMutation.isPending}>
              {upsertMutation.isPending ? <Spinner size="sm" /> : 'Save policy'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        title="Delete SLA policy"
        description={`New ${deleting?.priority ?? ''} tickets in ${deleting ? categoryName(deleting.categoryId) : ''} will no longer get an SLA target.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
      />
    </div>
  )
}

/* ----------------------------- Working hours tab --------------------------- */

function WorkingHoursTab({ readOnly }: { readOnly: boolean }) {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['working-hours'], queryFn: slaApi.getWorkingHours })
  const [rows, setRows] = useState<WorkingHours[]>(DEFAULT_HOURS)

  useEffect(() => {
    if (data?.length) {
      setRows(DAYS.map((d) => data.find((w) => w.dayOfWeek === d) ?? DEFAULT_HOURS[DAYS.indexOf(d)]))
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: () => slaApi.updateWorkingHours(rows.map(({ id: _id, ...rest }) => rest as WorkingHours)),
    onSuccess: () => {
      toast.success('Working hours saved — SLA timers only tick inside these windows')
      queryClient.invalidateQueries({ queryKey: ['working-hours'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to save working hours')),
  })

  const patch = (day: DayOfWeek, changes: Partial<WorkingHours>) =>
    setRows((prev) => prev.map((r) => (r.dayOfWeek === day ? { ...r, ...changes } : r)))

  if (isLoading) {
    return <div className="space-y-3">{DAYS.map((d) => <Skeleton key={d} className="h-10 w-full" />)}</div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Business hours</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          SLA countdowns pause outside these hours and on holidays.
          {readOnly && ' Only a Company Admin can change them.'}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.map((r) => (
          <div key={r.dayOfWeek} className="grid grid-cols-[3.5rem_auto_1fr_auto_1fr] items-center gap-3">
            <span className="text-xs font-medium text-foreground">{r.dayOfWeek}</span>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                id={`wh-active-${r.dayOfWeek}`}
                type="checkbox"
                className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                checked={r.isWorkingDay}
                disabled={readOnly}
                onChange={(e) => patch(r.dayOfWeek, { isWorkingDay: e.target.checked })}
              />
              Working day
            </label>
            <Input
              id={`wh-start-${r.dayOfWeek}`}
              type="time"
              value={r.startTime.slice(0, 5)}
              disabled={readOnly || !r.isWorkingDay}
              onChange={(e) => patch(r.dayOfWeek, { startTime: e.target.value })}
              className="h-8"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              id={`wh-end-${r.dayOfWeek}`}
              type="time"
              value={r.endTime.slice(0, 5)}
              disabled={readOnly || !r.isWorkingDay}
              onChange={(e) => patch(r.dayOfWeek, { endTime: e.target.value })}
              className="h-8"
            />
          </div>
        ))}
        {!readOnly && (
          <div className="flex justify-end pt-3">
            <Button id="btn-save-hours" size="sm" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Spinner size="sm" /> : 'Save working hours'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/* ------------------------------- Holidays tab ------------------------------ */

function HolidaysTab() {
  const queryClient = useQueryClient()
  const [date, setDate] = useState('')
  const [label, setLabel] = useState('')

  const { data: holidays, isLoading } = useQuery({ queryKey: ['holidays'], queryFn: slaApi.listHolidays })

  const addMutation = useMutation({
    mutationFn: () => slaApi.addHoliday({ holidayDate: date, label: label || undefined }),
    onSuccess: () => {
      toast.success('Holiday added')
      setDate('')
      setLabel('')
      queryClient.invalidateQueries({ queryKey: ['holidays'] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to add holiday')),
  })

  const deleteMutation = useMutation({
    mutationFn: slaApi.deleteHoliday,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['holidays'] }),
    onError: (err) => toast.error(errMessage(err, 'Failed to remove holiday')),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Public holidays</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">SLA timers do not tick on these dates.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="holiday-date">Date</Label>
            <Input id="holiday-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 w-40" />
          </div>
          <div className="space-y-1.5 flex-1 min-w-40">
            <Label htmlFor="holiday-label">Label (optional)</Label>
            <Input id="holiday-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Eid al-Fitr" className="h-8" />
          </div>
          <Button id="btn-add-holiday" size="sm" onClick={() => addMutation.mutate()} disabled={!date || addMutation.isPending}>
            {addMutation.isPending ? <Spinner size="sm" /> : <><Plus className="h-3.5 w-3.5" /> Add</>}
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-2">{[1, 2].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : !holidays?.length ? (
          <EmptyState icon={CalendarOff} title="No holidays configured" />
        ) : (
          <div className="divide-y divide-border">
            {[...holidays]
              .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate))
              .map((h) => (
                <div key={h.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-foreground tabular-nums">{h.holidayDate}</span>
                    {h.label && <span className="text-xs text-muted-foreground">{h.label}</span>}
                  </div>
                  <Button
                    id={`btn-del-holiday-${h.id}`}
                    variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    aria-label="Remove holiday"
                    onClick={() => deleteMutation.mutate(h.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/* ---------------------------------- Page ----------------------------------- */

export function SlaSettingsPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('policies')
  const isCompanyAdmin = user?.role === 'COMPANY_ADMIN'

  return (
    <AppShell title="SLA Settings">
      <div className="space-y-4 animate-fade-in max-w-3xl">
        <Tabs
          tabs={[
            { value: 'policies', label: 'Policies' },
            { value: 'hours', label: 'Working Hours' },
            { value: 'holidays', label: 'Holidays' },
          ]}
          value={tab}
          onChange={setTab}
        />
        {tab === 'policies' && <PoliciesTab />}
        {tab === 'hours' && <WorkingHoursTab readOnly={!isCompanyAdmin} />}
        {tab === 'holidays' && <HolidaysTab />}
      </div>
    </AppShell>
  )
}
