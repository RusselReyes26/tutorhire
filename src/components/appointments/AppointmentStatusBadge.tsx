import { Icon } from '@iconify/react'
import type { AppointmentStatus } from '@/types/appointment'

const STATUS_CONFIG: Record<
  AppointmentStatus,
  { className: string; icon: string; label: string; dotColor: string }
> = {
  pending: {
    className: 'appt-status-badge--pending',
    icon: 'ph:clock',
    label: 'Pending',
    dotColor: '#f59e0b',
  },
  confirmed: {
    className: 'appt-status-badge--confirmed',
    icon: 'ph:check-circle',
    label: 'Confirmed',
    dotColor: '#06b6d4',
  },
  completed: {
    className: 'appt-status-badge--completed',
    icon: 'ph:check-circle-fill',
    label: 'Completed',
    dotColor: '#10b981',
  },
  cancelled: {
    className: 'appt-status-badge--cancelled',
    icon: 'ph:x-circle',
    label: 'Cancelled',
    dotColor: '#f43f5e',
  },
  declined: {
    className: 'appt-status-badge--declined',
    icon: 'ph:x-circle',
    label: 'Declined',
    dotColor: '#f43f5e',
  },
}

interface AppointmentStatusBadgeProps {
  status: AppointmentStatus
}

export function AppointmentStatusBadge({ status }: AppointmentStatusBadgeProps) {
  const config = STATUS_CONFIG[status]

  return (
    <span className={`appt-status-badge ${config.className}`}>
      <span className="appt-status-dot" style={{ background: config.dotColor }} />
      <Icon icon={config.icon} width={11} />
      {config.label}
    </span>
  )
}
