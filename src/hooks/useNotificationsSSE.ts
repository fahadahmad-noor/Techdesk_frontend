import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { notificationApi } from '@/api/notificationApi'
import { connectNotifications } from '@/lib/sse'
import { useAuth } from '@/auth/AuthContext'
import type { NotificationResponse } from '@/types/notification'

export function useNotificationsSSE() {
  const { accessToken, isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return

    const disconnect = connectNotifications(
      accessToken,
      (notification: NotificationResponse) => {
        // Prepend to the cached list instantly — zero-latency update
        queryClient.setQueryData<{ pages?: { content: NotificationResponse[] }[] }>(
          ['notifications'],
          (old) => {
            if (!old) return old
            return {
              ...old,
              pages: old.pages?.map((page, i) =>
                i === 0 ? { ...page, content: [notification, ...page.content] } : page
              ),
            }
          }
        )
        // bump unread count
        queryClient.setQueryData<{ count: number }>(['notifications', 'unread-count'], (old) =>
          old ? { count: old.count + 1 } : { count: 1 }
        )
      }
    )

    return disconnect
  }, [isAuthenticated, accessToken, queryClient])
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: notificationApi.unreadCount,
    refetchInterval: 60_000,
  })
}
