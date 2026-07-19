import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type {
  User, Role, Department,
  CreateUserRequest, InviteUserRequest, UpdateUserRequest, UserListFilters,
} from '@/types/user'

export const userApi = {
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
}
