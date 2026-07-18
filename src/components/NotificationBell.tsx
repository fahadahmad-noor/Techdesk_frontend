import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { notificationApi } from '@/api/notificationApi'
import { useUnreadCount } from '@/hooks/useNotificationsSSE'
import { cn } from '@/lib/utils'

function formatTime(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return d.toLocaleDateString()
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const { data: unreadData } = useUnreadCount()
  const unreadCount = unreadData?.count ?? 0

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.list({ page: 0, size: 10 }),
    enabled: open,
  })

  const markRead = useMutation({
    mutationFn: notificationApi.markRead,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] })
      queryClient.setQueryData<typeof notifications>(['notifications'], (old) => {
        if (!old) return old
        return {
          ...old,
          content: old.content.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        }
      })
      queryClient.setQueryData<{ count: number }>(['notifications', 'unread-count'], (old) =>
        old && old.count > 0 ? { count: old.count - 1 } : { count: 0 }
      )
    },
  })

  const items = notifications?.content ?? []

  return (
    <div className="relative">
      <Button
        id="notification-bell-btn"
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        className="relative"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground animate-fade-in">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className={cn(
              'absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border border-border bg-popover shadow-lg',
              'animate-fade-in'
            )}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="text-sm font-semibold text-foreground">Notifications</span>
              {unreadCount > 0 && (
                <Badge variant="default">{unreadCount} new</Badge>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto scrollbar-thin">
              {isLoading && (
                <div className="p-4 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isLoading && items.length === 0 && (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  You're all caught up!
                </p>
              )}

              {!isLoading && items.map((n) => (
                <button
                  key={n.id}
                  id={`notification-${n.id}`}
                  onClick={() => { if (!n.isRead) markRead.mutate(n.id) }}
                  className={cn(
                    'w-full text-left px-4 py-3 transition-colors duration-150 ease-out',
                    'hover:bg-accent border-b border-border last:border-0',
                    !n.isRead && 'bg-primary/5'
                  )}
                >
                  <div className="flex items-start gap-2">
                    {!n.isRead && (
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                    )}
                    <div className={cn('flex-1', n.isRead && 'pl-3.5')}>
                      <p className="text-xs font-medium text-foreground leading-snug">{n.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1">{formatTime(n.createdAt)}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
