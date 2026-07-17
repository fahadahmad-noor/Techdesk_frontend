import { Badge } from '@/components/ui/badge'
import type { Priority } from '@/types/ticket'

const priorityConfig: Record<Priority, { label: string; variant: 'default' | 'warning' | 'danger' | 'secondary' }> = {
  LOW: { label: 'Low', variant: 'secondary' },
  MEDIUM: { label: 'Medium', variant: 'default' },
  HIGH: { label: 'High', variant: 'warning' },
  CRITICAL: { label: 'Critical', variant: 'danger' },
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const config = priorityConfig[priority] ?? { label: priority, variant: 'secondary' as const }
  return <Badge variant={config.variant}>{config.label}</Badge>
}
