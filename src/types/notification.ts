export interface NotificationResponse {
  id: string
  userId: string
  title: string
  message: string
  type: string
  isRead: boolean
  createdAt: string
}

export interface UnreadCountResponse {
  count: number
}
