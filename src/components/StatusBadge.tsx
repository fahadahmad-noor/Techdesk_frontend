import { Badge } from '@/components/ui/badge'
import type { TicketStatus } from '@/types/ticket'

const statusConfig: Record<TicketStatus, { label: string; variant: 'default' | 'info' | 'warning' | 'success' | 'danger' | 'secondary' }> = {
  OPEN: { label: 'Open', variant: 'info' },
  AUTO_ASSIGNED: { label: 'Auto Assigned', variant: 'info' },
  IN_PROGRESS: { label: 'In Progress', variant: 'warning' },
  WAITING_FOR_EMPLOYEE: { label: 'Waiting: Employee', variant: 'secondary' },
  WAITING_FOR_APPROVAL: { label: 'Waiting: Approval', variant: 'secondary' },
  ESCALATED: { label: 'Escalated', variant: 'danger' },
  RESOLVED: { label: 'Resolved', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'secondary' },
  REOPENED: { label: 'Reopened', variant: 'warning' },
  CANCELLED: { label: 'Cancelled', variant: 'secondary' },
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const config = statusConfig[status] ?? { label: status, variant: 'secondary' as const }
  return <Badge variant={config.variant}>{config.label}</Badge>
}
