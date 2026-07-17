import { fetchEventSource } from '@microsoft/fetch-event-source'
import type { NotificationResponse } from '@/types/notification'

export function connectNotifications(
  token: string,
  onEvent: (notification: NotificationResponse) => void,
  onError?: (err: unknown) => void
): () => void {
  const controller = new AbortController()

  fetchEventSource('/api/notifications/stream', {
    headers: { Authorization: `Bearer ${token}` },
    signal: controller.signal,
    onmessage(ev) {
      if (ev.event === 'notification') {
        try {
          const data: NotificationResponse = JSON.parse(ev.data)
          onEvent(data)
        } catch {
          // ignore parse errors
        }
      }
    },
    onerror(err) {
      onError?.(err)
    },
    openWhenHidden: true,
  })

  return () => controller.abort()
}
