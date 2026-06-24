import { Icon } from '@iconify/react'
import type { Assignment } from '@/types/assignment'
import { countAssignmentsByDisplayStatus } from '@/utils/assignmentDisplay'

const SUMMARY_ITEMS = [
  {
    key: 'overdue' as const,
    label: 'Overdue',
    icon: 'ph:warning-fill',
    color: '#f43f5e',
    bg: 'rgba(244,63,94,0.1)',
  },
  {
    key: 'pending' as const,
    label: 'Pending',
    icon: 'ph:clock-fill',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.1)',
  },
  {
    key: 'submitted' as const,
    label: 'Submitted',
    icon: 'ph:paper-plane-tilt-fill',
    color: '#06b6d4',
    bg: 'rgba(6,182,212,0.1)',
  },
  {
    key: 'graded' as const,
    label: 'Graded',
    icon: 'ph:check-circle-fill',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.1)',
  },
]

interface AssignmentSummaryStatsProps {
  assignments: Assignment[]
}

export function AssignmentSummaryStats({ assignments }: AssignmentSummaryStatsProps) {
  const counts = countAssignmentsByDisplayStatus(assignments)

  return (
    <div className="assign-summary-grid">
      {SUMMARY_ITEMS.map((item) => (
        <div key={item.key} className="glass-card assign-summary-card">
          <div className="assign-summary-icon" style={{ background: item.bg }}>
            <Icon icon={item.icon} width={20} style={{ color: item.color }} />
          </div>
          <div>
            <div className="assign-summary-value">{counts[item.key]}</div>
            <div className="assign-summary-label">{item.label}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
