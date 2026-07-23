import { Link } from 'react-router-dom'
import type { Assignment } from '@/types/assignment'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant } from '@/types/ui'

const STATUS_STYLES: Record<Assignment['status'], string> = {
  assigned: 'bg-amber-100 text-amber-800',
  returned: 'bg-orange-100 text-orange-800',
  submitted: 'bg-blue-100 text-blue-800',
  graded: 'bg-green-100 text-green-800',
}

const STATUS_LABELS: Record<Assignment['status'], string> = {
  assigned: 'Assigned',
  returned: 'Returned',
  submitted: 'Submitted',
  graded: 'Graded',
}

interface AssignmentCardProps {
  assignment: Assignment
  detailPath: string
  subtitle: string
  variant?: UiVariant
}

export function AssignmentCard({ assignment, detailPath, subtitle, variant = 'default' }: AssignmentCardProps) {
  const dueDate = new Date(assignment.dueDate)
  const isOverdue = assignment.status === 'assigned' && dueDate < new Date()
  const elevated = isElevatedVariant(variant)

  return (
    <Link
      to={detailPath}
      className={
        elevated
          ? 'glass-card block p-5 transition hover:opacity-95'
          : 'block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md'
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            className={elevated ? 'font-semibold' : 'font-semibold text-slate-900'}
            style={elevated ? { color: 'var(--text-primary)' } : undefined}
          >
            {assignment.title}
          </h3>
          <p
            className={elevated ? 'mt-1 text-sm' : 'mt-1 text-sm text-slate-500'}
            style={elevated ? { color: 'var(--text-muted)' } : undefined}
          >
            {subtitle}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[assignment.status]}`}
        >
          {STATUS_LABELS[assignment.status]}
        </span>
      </div>

      <p
        className={elevated ? 'mt-2 text-sm' : 'mt-2 text-sm text-slate-600'}
        style={elevated ? { color: 'var(--text-secondary)' } : undefined}
      >
        {assignment.subject}
      </p>

      <p
        className={`mt-3 text-sm ${isOverdue ? 'font-medium text-red-500' : elevated ? '' : 'text-slate-500'}`}
        style={!isOverdue && elevated ? { color: 'var(--text-muted)' } : undefined}
      >
        Due: {dueDate.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}
        {isOverdue && ' (overdue)'}
      </p>
    </Link>
  )
}
