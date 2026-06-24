import { Icon } from '@iconify/react'
import type { FindTutorCardTone } from '@/utils/findTutors'

const STATUS_CONFIG: Record<
  FindTutorCardTone,
  { className: string; icon: string; label: string }
> = {
  verified: {
    className: 'find-tutor-status-badge--verified',
    icon: 'ph:seal-check-fill',
    label: 'Verified',
  },
  pending: {
    className: 'find-tutor-status-badge--pending',
    icon: 'ph:clock-fill',
    label: 'Pending Review',
  },
  unavailable: {
    className: 'find-tutor-status-badge--unavailable',
    icon: 'ph:pause-circle-fill',
    label: 'Not Accepting',
  },
}

interface FindTutorStatusBadgeProps {
  tone: FindTutorCardTone
}

export function FindTutorStatusBadge({ tone }: FindTutorStatusBadgeProps) {
  const config = STATUS_CONFIG[tone]

  return (
    <span className={`find-tutor-status-badge ${config.className}`}>
      <Icon icon={config.icon} width={12} />
      {config.label}
    </span>
  )
}
