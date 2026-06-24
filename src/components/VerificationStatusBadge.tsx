import type { VerificationStatus } from '@/types/verification'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'
import {
  getVerificationStatusLabel,
  getVerificationStatusStyle,
} from '@/utils/verification'

interface VerificationStatusBadgeProps {
  status: VerificationStatus
  verified?: boolean
  variant?: UiVariant
}

function studentStatusClass(status: VerificationStatus, verified?: boolean): string {
  const displayStatus = verified && status === 'approved' ? 'approved' : status
  switch (displayStatus) {
    case 'approved':
      return 'student-status-tag student-status-tag--approved'
    case 'pending_review':
      return 'student-status-tag student-status-tag--pending'
    case 'rejected':
      return 'student-status-tag student-status-tag--rejected'
    default:
      return 'student-status-tag student-status-tag--default'
  }
}

export function VerificationStatusBadge({
  status,
  verified,
  variant = 'default',
}: VerificationStatusBadgeProps) {
  const displayStatus = verified && status === 'approved' ? 'approved' : status

  if (isElevatedVariant(variant)) {
    return (
      <span className={studentStatusClass(status, verified).replace(/student-/g, `${shellPrefix(variant)}-`)}>
        {getVerificationStatusLabel(displayStatus)}
      </span>
    )
  }

  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getVerificationStatusStyle(displayStatus)}`}
    >
      {getVerificationStatusLabel(displayStatus)}
    </span>
  )
}
