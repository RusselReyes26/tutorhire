import { Icon } from '@iconify/react'
import {
  formatParentStudentRelationship,
  getParentStudentRelationshipOption,
  type ParentStudentRelationship,
} from '@/constants/parentStudentRelationship'

interface ParentRelationshipBadgeProps {
  relationship: ParentStudentRelationship | null | undefined
  size?: 'sm' | 'md'
  showIcon?: boolean
}

export function ParentRelationshipBadge({
  relationship,
  size = 'sm',
  showIcon = true,
}: ParentRelationshipBadgeProps) {
  const option = getParentStudentRelationshipOption(relationship)
  const compact = size === 'sm'

  return (
    <span
      className="parent-relationship-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: compact ? 4 : 6,
        padding: compact ? '3px 8px' : '5px 10px',
        borderRadius: 999,
        background: option.tint,
        color: option.color,
        fontSize: compact ? 11 : 12,
        fontWeight: 600,
        letterSpacing: '0.01em',
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      }}
    >
      {showIcon ? <Icon icon={option.icon} width={compact ? 12 : 14} /> : null}
      {formatParentStudentRelationship(relationship)}
    </span>
  )
}
