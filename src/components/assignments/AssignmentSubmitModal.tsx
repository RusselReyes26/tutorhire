import { AssignmentSubmitForm } from '@/components/assignments/AssignmentSubmitForm'
import type { Assignment } from '@/types/assignment'

interface AssignmentSubmitModalProps {
  assignment: Assignment | null
  studentUid: string
  onClose: () => void
  onSubmitted: (assignment: Assignment) => void
}

export function AssignmentSubmitModal({
  assignment,
  studentUid,
  onClose,
  onSubmitted,
}: AssignmentSubmitModalProps) {
  if (!assignment) return null

  return (
    <div className="assign-modal-backdrop open" role="presentation" onClick={onClose}>
      <div
        className="assign-modal-box"
        role="dialog"
        aria-labelledby="assign-submit-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div id="assign-submit-title" style={{ display: 'none' }}>
          Submit Assignment
        </div>
        <AssignmentSubmitForm
          assignment={assignment}
          studentUid={studentUid}
          onCancel={onClose}
          onSubmitted={(updated) => {
            onSubmitted(updated)
            onClose()
          }}
        />
      </div>
    </div>
  )
}
