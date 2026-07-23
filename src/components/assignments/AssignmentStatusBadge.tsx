import { Icon } from '@iconify/react'
import type { AssignmentDisplayStatus } from '@/utils/assignmentDisplay'

const STATUS_CONFIG: Record<
  AssignmentDisplayStatus,
  { className: string; icon: string; label: string; dot: string }
> = {
  overdue: {
    className: 'assign-status-badge--overdue',
    icon: 'ph:warning-fill',
    label: 'Overdue',
    dot: '#f43f5e',
  },
  pending: {
    className: 'assign-status-badge--pending',
    icon: 'ph:clock',
    label: 'Pending',
    dot: '#f59e0b',
  },
  submitted: {
    className: 'assign-status-badge--submitted',
    icon: 'ph:paper-plane-tilt',
    label: 'Submitted',
    dot: '#06b6d4',
  },
  graded: {
    className: 'assign-status-badge--graded',
    icon: 'ph:check-circle-fill',
    label: 'Graded',
    dot: '#10b981',
  },
  returned: {
    className: 'assign-status-badge--returned',
    icon: 'ph:arrow-u-up-left-fill',
    label: 'Returned',
    dot: '#f59e0b',
  },
}

interface AssignmentStatusBadgeProps {
  status: AssignmentDisplayStatus
}

export function AssignmentStatusBadge({ status }: AssignmentStatusBadgeProps) {
  const config = STATUS_CONFIG[status]

  return (
    <span className={`assign-status-badge ${config.className}`}>
      <span className="assign-status-dot" style={{ background: config.dot }} />
      <Icon icon={config.icon} width={11} />
      {config.label}
    </span>
  )
}
