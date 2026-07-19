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
}

export interface CurrentUser {
  userId: string
  email: string
  role: string
  tenantId: string
  tenantSchema: string
}
