import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { NotificationResponse, UnreadCountResponse } from '@/types/notification'

export const notificationApi = {
  list: (params?: { page?: number; size?: number }) =>
    axiosInstance.get<Page<NotificationResponse>>('/notifications', { params }).then((r) => r.data),

  unreadCount: () =>
    axiosInstance.get<UnreadCountResponse>('/notifications/unread-count').then((r) => r.data),

  markRead: (id: string) =>
    axiosInstance.patch<NotificationResponse>(`/notifications/${id}/read`).then((r) => r.data),
}
