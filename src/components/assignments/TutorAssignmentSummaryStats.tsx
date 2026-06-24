import { Icon } from '@iconify/react'
import type { Assignment } from '@/types/assignment'
import { countTutorAssignmentStats } from '@/utils/tutorAssignmentDisplay'

const SUMMARY_ITEMS = [
  {
    key: 'total' as const,
    label: 'Total',
    icon: 'ph:notebook-fill',
    color: '#8b5cf6',
    bg: 'rgba(139,92,246,0.1)',
    valueColor: 'var(--text-primary)',
  },
  {
    key: 'pending' as const,
    label: 'Pending',
    icon: 'ph:clock-fill',
    color: 'var(--pending-text, #d97706)',
    bg: 'var(--pending-bg, rgba(217,119,6,0.08))',
    valueColor: 'var(--pending-text, #d97706)',
  },
  {
    key: 'submitted' as const,
    label: 'Submitted',
    icon: 'ph:paper-plane-tilt-fill',
    color: 'var(--info-text, #06b6d4)',
    bg: 'var(--info-bg, rgba(6,182,212,0.06))',
    valueColor: 'var(--info-text, #06b6d4)',
  },
  {
    key: 'graded' as const,
    label: 'Graded',
    icon: 'ph:check-circle-fill',
    color: 'var(--grade-a-text, #10b981)',
    bg: 'var(--grade-a-bg, rgba(16,185,129,0.08))',
    valueColor: 'var(--grade-a-text, #10b981)',
  },
]

interface TutorAssignmentSummaryStatsProps {
  assignments: Assignment[]
}

export function TutorAssignmentSummaryStats({ assignments }: TutorAssignmentSummaryStatsProps) {
  const counts = countTutorAssignmentStats(assignments)

  return (
    <div className="tutor-asgn-stats-row">
      {SUMMARY_ITEMS.map((item) => (
        <div key={item.key} className="tutor-stat-mini">
          <div className="tutor-stat-mini-icon" style={{ background: item.bg }}>
            <Icon icon={item.icon} width={18} style={{ color: item.color }} />
          </div>
          <div>
            <div className="tutor-stat-mini-value" style={{ color: item.valueColor }}>
              {counts[item.key]}
            </div>
            <div className="tutor-stat-mini-label">{item.label}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
