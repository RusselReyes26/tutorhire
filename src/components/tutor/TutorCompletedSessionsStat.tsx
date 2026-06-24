import { Icon } from '@iconify/react'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'
import { formatCompletedSessionsLabel } from '@/utils/tutorSessions'

interface TutorCompletedSessionsStatProps {
  count: number
  variant?: UiVariant
}

export function TutorCompletedSessionsStat({
  count,
  variant = 'default',
}: TutorCompletedSessionsStatProps) {
  const label = formatCompletedSessionsLabel(count)
  if (!label) return null

  if (isElevatedVariant(variant)) {
    const prefix = shellPrefix(variant)!
    return (
      <p
        className={`${prefix}-rating-count`}
        style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}
      >
        <Icon icon="ph:check-circle" width={14} style={{ color: '#10b981', flexShrink: 0 }} />
        {label}
      </p>
    )
  }

  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
      <Icon icon="ph:check-circle" width={14} style={{ color: '#10b981' }} />
      {label}
    </p>
  )
}
