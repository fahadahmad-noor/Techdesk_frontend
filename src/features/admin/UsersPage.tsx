import { useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Users, UserPlus, Mail, Pencil, Wrench } from 'lucide-react'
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
import { userApi } from '@/api/userApi'
import type { User } from '@/types/user'

const USER_STATUSES = ['ACTIVE', 'DISABLED', 'INVITED']

function statusVariant(status: string) {
  if (status === 'ACTIVE') return 'success' as const
  if (status === 'DISABLED') return 'danger' as const
  return 'warning' as const
}

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

// Staff Skill management modal — strictly scoped to IT_STAFF users
function StaffSkillsDialog({ user, onClose }: { user: User | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [newSkill, setNewSkill] = useState('')

  const isItStaff = user?.role === 'IT_STAFF'

  const { data: skills, isLoading } = useQuery({
    queryKey: ['staff-skills', user?.id],
    queryFn: () => userApi.getStaffSkills(user!.id),
    enabled: !!user && isItStaff,
  })

  const addMutation = useMutation({
    mutationFn: (skill: string) => userApi.addStaffSkill(user!.id, skill),
    onSuccess: () => {
      toast.success('Skill added')
      setNewSkill('')
      queryClient.invalidateQueries({ queryKey: ['staff-skills', user?.id] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to add skill')),
  })

  const removeMutation = useMutation({
    mutationFn: (skill: string) => userApi.deleteStaffSkill(user!.id, skill),
    onSuccess: () => {
      toast.success('Skill removed')
      queryClient.invalidateQueries({ queryKey: ['staff-skills', user?.id] })
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to remove skill')),
  })

  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!newSkill.trim()) return
    addMutation.mutate(newSkill.trim())
  }

  const SUGGESTED_SKILLS = ['networking', 'hardware', 'software', 'security']

  return (
    <Dialog open={!!user} onClose={onClose} title={`Manage Skills — ${user?.firstName ?? ''} ${user?.lastName ?? user?.email ?? ''}`} className="max-w-lg">
      <div className="space-y-4">
        {!isItStaff ? (
          <p className="text-xs text-danger">Skills can strictly only be assigned to IT Staff members.</p>
        ) : (
          <>
            <div>
              <Label className="text-xs">Current Skill Tags</Label>
              <div className="flex flex-wrap gap-1.5 mt-2 min-h-[36px] p-2 rounded-md border border-border bg-muted/20">
                {isLoading ? (
                  <Skeleton className="h-6 w-24" />
                ) : !skills?.length ? (
                  <span className="text-xs text-muted-foreground italic">No skills assigned yet</span>
                ) : (
                  skills.map((skill) => (
                    <Badge key={skill} variant="outline" className="gap-1.5 py-1 px-2 text-xs font-mono">
                      {skill}
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground text-xs"
                        onClick={() => removeMutation.mutate(skill)}
                        disabled={removeMutation.isPending}
                      >
                        ×
                      </button>
                    </Badge>
                  ))
                )}
              </div>
            </div>

            {/* Suggestions */}
            <div>
              <Label className="text-[11px] text-muted-foreground">Quick Add Suggestions</Label>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {SUGGESTED_SKILLS.map((s) => (
                  <Button
                    key={s}
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-6 text-[10px] px-2"
                    disabled={skills?.includes(s) || addMutation.isPending}
                    onClick={() => addMutation.mutate(s)}
                  >
                    + {s}
                  </Button>
                ))}
              </div>
            </div>

            {/* Custom Input */}
            <form onSubmit={handleAdd} className="flex gap-2 pt-2 border-t border-border">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Custom skill (e.g. cloud, database)"
                className="text-xs h-8"
              />
              <Button type="submit" size="sm" className="h-8 text-xs" disabled={!newSkill.trim() || addMutation.isPending}>
                {addMutation.isPending ? <Spinner size="sm" /> : 'Add'}
              </Button>
            </form>
          </>
        )}
      </div>
    </Dialog>
  )
}

export function UsersPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState('')
  const [roleId, setRoleId] = useState('')
  const [departmentId, setDepartmentId] = useState('')

  const [inviteOpen, setInviteOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [toggling, setToggling] = useState<User | null>(null)
  const [managingSkills, setManagingSkills] = useState<User | null>(null)

  const { data: users, isLoading } = useQuery({
    queryKey: ['users', { page, status, roleId, departmentId }],
    queryFn: () => userApi.list({
      page, size: 20,
      status: status || undefined,
      roleId: roleId || undefined,
      departmentId: departmentId || undefined,
    }),
  })
  const { data: roles } = useQuery({ queryKey: ['roles'], queryFn: userApi.listRoles })
  const { data: departments } = useQuery({ queryKey: ['departments'], queryFn: userApi.listDepartments })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['users'] })

  const inviteMutation = useMutation({
    mutationFn: userApi.invite,
    onSuccess: () => {
      toast.success('Invitation sent')
      setInviteOpen(false)
      invalidate()
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to send invitation')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof userApi.update>[1] }) =>
      userApi.update(id, data),
    onSuccess: () => {
      toast.success('User updated')
      setEditing(null)
      setToggling(null)
      invalidate()
    },
    onError: (err) => toast.error(errMessage(err, 'Failed to update user')),
  })

  const handleInvite = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    inviteMutation.mutate({
      email: String(fd.get('email')),
      roleId: String(fd.get('roleId')),
      departmentId: String(fd.get('departmentId')) || undefined,
    })
  }

  const handleEdit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editing) return
    const fd = new FormData(e.currentTarget)
    updateMutation.mutate({
      id: editing.id,
      data: {
        firstName: String(fd.get('firstName')) || undefined,
        lastName: String(fd.get('lastName')) || undefined,
        roleId: String(fd.get('roleId')) || undefined,
        departmentId: String(fd.get('departmentId')) || undefined,
      },
    })
  }

  const hasFilters = Boolean(status || roleId || departmentId)

  return (
    <AppShell title="User Management">
      <div className="space-y-4 animate-fade-in">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <Select id="filter-user-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} className="w-36">
            <option value="">All statuses</option>
            {USER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select id="filter-user-role" value={roleId} onChange={(e) => { setRoleId(e.target.value); setPage(0) }} className="w-40">
            <option value="">All roles</option>
            {(roles ?? []).map((r) => <option key={r.id} value={r.id}>{r.name.replace(/_/g, ' ')}</option>)}
          </Select>
          <Select id="filter-user-dept" value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(0) }} className="w-40">
            <option value="">All departments</option>
            {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => { setStatus(''); setRoleId(''); setDepartmentId(''); setPage(0) }}>
              Clear
            </Button>
          )}
          <div className="ml-auto">
            <Button id="btn-invite-user" size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" /> Invite user
            </Button>
          </div>
        </div>

        {/* List */}
        <Card>
          <CardContent className="pt-5">
            {isLoading ? (
              <div className="space-y-3">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : !users?.content.length ? (
              <EmptyState icon={Users} title="No users found" description={hasFilters ? 'Try adjusting the filters.' : 'Invite your first team member.'} />
            ) : (
              <>
                <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-4 text-[10px] font-medium uppercase tracking-wide text-muted-foreground pb-2 border-b border-border">
                  <span>User</span><span>Role</span><span>Department</span><span>Status</span><span></span>
                </div>
                <div className="divide-y divide-border">
                  {users.content.map((u) => (
                    <div key={u.id} id={`user-row-${u.id}`} className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-4 items-center py-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {[u.firstName, u.lastName].filter(Boolean).join(' ') || u.email}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">{u.email}</p>
                      </div>
                      <span className="text-xs text-foreground">{u.role.replace(/_/g, ' ')}</span>
                      <span className="text-xs text-muted-foreground">{u.departmentName ?? '—'}</span>
                      <Badge variant={statusVariant(u.status)}>{u.status}</Badge>
                      <div className="flex items-center gap-1">
                        {u.role === 'IT_STAFF' && (
                          <Button
                            id={`btn-skills-user-${u.id}`}
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setManagingSkills(u)}
                            title="Manage IT Staff Skills"
                          >
                            <Wrench className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button id={`btn-edit-user-${u.id}`} variant="ghost" size="icon" className="h-7 w-7" aria-label="Edit user" onClick={() => setEditing(u)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {u.status !== 'INVITED' && (
                          <Button
                            id={`btn-toggle-user-${u.id}`}
                            variant="outline" size="sm" className="h-7 text-xs"
                            onClick={() => setToggling(u)}
                          >
                            {u.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <Pagination page={users} onPageChange={setPage} />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Skills dialog */}
      <StaffSkillsDialog user={managingSkills} onClose={() => setManagingSkills(null)} />

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite user" description="The user receives an email link to set their password.">
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input id="invite-email" name="email" type="email" required placeholder="person@company.com" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-role">Role</Label>
            <Select id="invite-role" name="roleId" required defaultValue="">
              <option value="" disabled>Select a role…</option>
              {(roles ?? []).filter((r) => r.name !== 'SUPER_ADMIN').map((r) => (
                <option key={r.id} value={r.id}>{r.name.replace(/_/g, ' ')}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-dept">Department (optional)</Label>
            <Select id="invite-dept" name="departmentId" defaultValue="">
              <option value="">No department</option>
              {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button id="btn-send-invite" type="submit" size="sm" disabled={inviteMutation.isPending}>
              {inviteMutation.isPending ? <Spinner size="sm" /> : <><Mail className="h-3.5 w-3.5" /> Send invite</>}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Edit user" description={editing?.email ?? ''}>
        {editing && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-first">First name</Label>
                <Input id="edit-first" name="firstName" defaultValue={editing.firstName ?? ''} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-last">Last name</Label>
                <Input id="edit-last" name="lastName" defaultValue={editing.lastName ?? ''} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-role">Role</Label>
              <Select id="edit-role" name="roleId" defaultValue={(roles ?? []).find((r) => r.name === editing.role)?.id ?? ''}>
                <option value="">Keep current role</option>
                {(roles ?? []).filter((r) => r.name !== 'SUPER_ADMIN').map((r) => (
                  <option key={r.id} value={r.id}>{r.name.replace(/_/g, ' ')}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-dept">Department</Label>
              <Select id="edit-dept" name="departmentId" defaultValue={editing.departmentId ?? ''}>
                <option value="">No department</option>
                {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
              <Button id="btn-save-user" type="submit" size="sm" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? <Spinner size="sm" /> : 'Save changes'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Enable/disable confirm */}
      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        onConfirm={() => toggling && updateMutation.mutate({
          id: toggling.id,
          data: { status: toggling.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' },
        })}
        title={toggling?.status === 'ACTIVE' ? 'Disable account' : 'Enable account'}
        description={
          toggling?.status === 'ACTIVE'
            ? `${toggling?.email} will no longer be able to sign in.`
            : `${toggling?.email} will regain access.`
        }
        confirmLabel={toggling?.status === 'ACTIVE' ? 'Disable' : 'Enable'}
        destructive={toggling?.status === 'ACTIVE'}
        loading={updateMutation.isPending}
      />
    </AppShell>
  )
}
