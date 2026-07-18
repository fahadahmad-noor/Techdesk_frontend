import { NotificationBell } from '@/components/NotificationBell'
import { useAuth } from '@/auth/AuthContext'

interface TopNavProps {
  title?: string
}

export function TopNav({ title }: TopNavProps) {
  const { user } = useAuth()

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-6 flex-shrink-0">
      <div>
        {title && (
          <h1 className="text-sm font-semibold text-foreground">{title}</h1>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground">
          <kbd className="font-mono">⌘</kbd>
          <kbd className="font-mono">K</kbd>
          <span>Search</span>
        </div>
        <NotificationBell />
        <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
          <span className="text-[10px] font-semibold text-primary">
            {user?.email?.charAt(0).toUpperCase()}
          </span>
        </div>
      </div>
    </header>
  )
}
