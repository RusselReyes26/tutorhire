import { Icon } from '@iconify/react'
import type { Assignment } from '@/types/assignment'
import { AssignmentDetailBody } from '@/components/assignments/AssignmentDetailBody'

interface AssignmentDetailModalProps {
  assignment: Assignment | null
  role: 'student' | 'parent'
  onClose: () => void
  fullPagePath?: string
}

export function AssignmentDetailModal({
  assignment,
  role,
  onClose,
  fullPagePath,
}: AssignmentDetailModalProps) {
  if (!assignment) return null

  return (
    <div className="assign-modal-backdrop open" role="presentation" onClick={onClose}>
      <div
        className="assign-modal-box assign-modal-box--wide"
        role="dialog"
        aria-labelledby="assign-detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
          <button type="button" className="assign-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="ph:x" width={20} />
          </button>
        </div>

        <div id="assign-detail-title">
          <AssignmentDetailBody assignment={assignment} role={role} />
        </div>

        {fullPagePath && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
            <a href={fullPagePath} className="assign-action-btn">
              <Icon icon="ph:arrow-square-out" width={14} />
              Open full page
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
