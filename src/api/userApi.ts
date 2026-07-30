import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type {
  AcceptInviteRequest, User, Role, Department,
  CreateUserRequest, InviteUserRequest, UpdateUserRequest, UserListFilters,
} from '@/types/user'

export const userApi = {
  // Unauthenticated — the invited user has no JWT yet. tenantIdentifier is sent as a header
  // (not a body field on AcceptInviteRequest) matching login()/forgotPassword()'s pattern, for
  // local dev where there's no real subdomain to resolve tenant from.
  acceptInvite: ({ tenantIdentifier, ...data }: AcceptInviteRequest) =>
    axiosInstance
      .post<User>('/users/accept-invite', data, tenantIdentifier ? { headers: { 'X-Tenant-ID': tenantIdentifier } } : undefined)
      .then((r) => r.data),

  list: (filters?: UserListFilters) =>
    axiosInstance.get<Page<User>>('/users', { params: filters }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<User>(`/users/${id}`).then((r) => r.data),

  create: (data: CreateUserRequest) =>
    axiosInstance.post<User>('/users', data).then((r) => r.data),

  invite: (data: InviteUserRequest) =>
    axiosInstance.post<User>('/users/invite', data).then((r) => r.data),

  update: (id: string, data: UpdateUserRequest) =>
    axiosInstance.patch<User>(`/users/${id}`, data).then((r) => r.data),

  permissions: (id: string) =>
    axiosInstance.get<string[]>(`/users/${id}/permissions`).then((r) => r.data),

  listRoles: () =>
    axiosInstance.get<Role[]>('/roles').then((r) => r.data),

  listDepartments: () =>
    axiosInstance.get<Department[]>('/departments').then((r) => r.data),

  createDepartment: (name: string) =>
    axiosInstance.post<Department>('/departments', { name }).then((r) => r.data),

  getStaffSkills: (staffId: string) =>
    axiosInstance.get<string[]>(`/tickets/staff/${staffId}/skills`).then((r) => r.data),

  addStaffSkill: (staffId: string, skill: string) =>
    axiosInstance.post<string[]>(`/tickets/staff/${staffId}/skills`, { skill }).then((r) => r.data),

  deleteStaffSkill: (staffId: string, skill: string) =>
    axiosInstance.delete<string[]>(`/tickets/staff/${staffId}/skills/${encodeURIComponent(skill)}`).then((r) => r.data),
}
