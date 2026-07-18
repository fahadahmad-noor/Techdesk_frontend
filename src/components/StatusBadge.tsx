import { Badge } from '@/components/ui/badge'
import type { TicketStatus } from '@/types/ticket'

const statusConfig: Record<TicketStatus, { label: string; variant: 'default' | 'info' | 'warning' | 'success' | 'danger' | 'secondary' }> = {
  OPEN: { label: 'Open', variant: 'info' },
  IN_PROGRESS: { label: 'In Progress', variant: 'warning' },
  ON_HOLD: { label: 'On Hold', variant: 'secondary' },
  RESOLVED: { label: 'Resolved', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'secondary' },
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const config = statusConfig[status] ?? { label: status, variant: 'secondary' as const }
  return <Badge variant={config.variant}>{config.label}</Badge>
}
