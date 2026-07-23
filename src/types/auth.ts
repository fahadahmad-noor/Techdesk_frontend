export interface LoginRequest {
  email: string
  password: string
  tenantIdentifier?: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  mustChangePassword?: boolean
}

export interface CurrentUser {
  userId: string
  email: string
  role: string
  tenantId: string
  tenantSchema: string
}
