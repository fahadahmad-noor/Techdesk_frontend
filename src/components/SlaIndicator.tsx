import { useEffect, useState } from 'react'
import { AlertTriangle, Clock, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

function formatRemaining(ms: number): string {
  const totalMin = Math.floor(Math.abs(ms) / 60000)
  const d = Math.floor(totalMin / 1440)
  const h = Math.floor((totalMin % 1440) / 60)
  const m = totalMin % 60
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

interface SlaIndicatorProps {
  slaDueAt: string | null
  isBreached: boolean
  status?: string
  /** compact renders a small badge for table rows; default is a full card row */
  compact?: boolean
}

/**
 * Live SLA countdown. Green when comfortable, amber inside the final hour,
 * red (pulsing) once breached. State is always paired with an icon + label
 * so meaning never rides on color alone.
 */
export function SlaIndicator({ slaDueAt, isBreached, status, compact = false }: SlaIndicatorProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  if (!slaDueAt) {
    if (compact) return null
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock className="h-3.5 w-3.5" /> No SLA policy applied
      </div>
    )
  }

  const isTerminal = status === 'RESOLVED' || status === 'CLOSED'
  if (isTerminal && !isBreached) {
    return (
      <div
        id="sla-indicator"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border font-medium text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1.5 text-xs'
        )}
        title={`SLA target met (${new Date(slaDueAt).toLocaleString()})`}
      >
        <ShieldCheck className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        <span>SLA Met</span>
      </div>
    )
  }

  const due = new Date(slaDueAt).getTime()
  const remaining = due - now
  const breached = isBreached || remaining <= 0
  const warning = !breached && remaining <= 60 * 60 * 1000

  const state = breached
    ? { icon: AlertTriangle, label: `Breached ${formatRemaining(remaining)} ago`, cls: 'text-red-400 bg-red-500/10 border-red-500/30 animate-pulse' }
    : warning
      ? { icon: AlertTriangle, label: `${formatRemaining(remaining)} left`, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/30' }
      : { icon: ShieldCheck, label: `${formatRemaining(remaining)} left`, cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' }

  const Icon = state.icon

  return (
    <div
      id="sla-indicator"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border font-medium',
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1.5 text-xs',
        state.cls
      )}
      title={`SLA due ${new Date(slaDueAt).toLocaleString()}`}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{breached ? state.label : `SLA: ${state.label}`}</span>
    </div>
  )
}
