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
  /** true when the account still holds its provisioning-time temporary password */
  mustChangePassword?: boolean
}

export interface CurrentUser {
  userId: string
  email: string
  role: string
  tenantId: string
  tenantSchema: string
}
