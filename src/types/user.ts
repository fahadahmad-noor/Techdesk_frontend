export interface User {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  role: string
  status: string
  departmentId: string | null
  departmentName: string | null
  createdAt: string
}

export interface Role {
  id: string
  name: string
  description: string | null
  permissions: string[]
}

export interface Department {
  id: string
  name: string
}

export interface CreateUserRequest {
  email: string
  password: string
  firstName: string
  lastName: string
  roleId?: string
  departmentId?: string
}

export interface InviteUserRequest {
  email: string
  roleId: string
  departmentId?: string
}

export interface UpdateUserRequest {
  firstName?: string
  lastName?: string
  roleId?: string
  departmentId?: string
  status?: string
}

export interface AcceptInviteRequest {
  token: string
  firstName: string
  lastName: string
  password: string
  tenantIdentifier?: string
}

export interface UserListFilters {
  status?: string
  roleId?: string
  departmentId?: string
  page?: number
  size?: number
}
