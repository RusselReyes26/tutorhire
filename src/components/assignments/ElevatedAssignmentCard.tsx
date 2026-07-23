import { Icon } from '@iconify/react'
import type { Assignment } from '@/types/assignment'
import { AssignmentStatusBadge } from '@/components/assignments/AssignmentStatusBadge'
import {
  canSubmitAssignment,
  daysUntilDue,
  formatAssignmentDueDate,
  formatSubmittedAt,
  getAssignmentDisplayStatus,
  getAssignmentGradePercent,
  getSubjectColor,
  gradeColor,
  gradeLetter,
  parseGradeDisplay,
} from '@/utils/assignmentDisplay'

interface ElevatedAssignmentCardProps {
  assignment: Assignment
  subtitle: string
  role: 'student' | 'parent'
  onView: () => void
  onSubmit?: () => void
}

export function ElevatedAssignmentCard({
  assignment,
  subtitle,
  role,
  onView,
  onSubmit,
}: ElevatedAssignmentCardProps) {
  const displayStatus = getAssignmentDisplayStatus(assignment)
  const subjectColor = getSubjectColor(assignment.subject)
  const days = daysUntilDue(assignment.dueDate)
  const parsedGrade = parseGradeDisplay(assignment.grade)
  const percent = getAssignmentGradePercent(assignment) ?? parsedGrade.percent
  const showSubmit = canSubmitAssignment(assignment, role)
  const isGraded = displayStatus === 'graded'
  const isSubmitted = displayStatus === 'submitted'
  const isReturned = displayStatus === 'returned'
  const isOverdue = displayStatus === 'overdue'

  const dueLabel = isOverdue
    ? `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`
    : days === 0
      ? 'Due today'
      : `Due in ${days} day${days === 1 ? '' : 's'}`

  return (
    <article className="assign-card">
      <div className="assign-card-body">
        <div className="assign-card-header">
          <div className="assign-card-identity">
            <div
              className="assign-subject-icon"
              style={{ background: subjectColor.gradient }}
            >
              <div
                className="assign-subject-dot"
                style={{ background: subjectColor.dot }}
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <button
                type="button"
                className="assign-card-title assign-card-title-btn"
                onClick={onView}
              >
                {assignment.title}
              </button>
              <div className="assign-card-subtitle">{subtitle}</div>
            </div>
          </div>
          <AssignmentStatusBadge status={displayStatus} />
        </div>

        <p className="assign-card-desc">{assignment.description}</p>

        <div className="assign-card-meta">
          <span className={`assign-meta-item${isOverdue ? ' is-overdue' : ''}`}>
            <Icon icon="ph:calendar" width={12} />
            {dueLabel}
            <span style={{ color: 'var(--text-ghost)' }}>·</span>
            {formatAssignmentDueDate(assignment.dueDate)}
          </span>
          <span className="assign-meta-item">
            <Icon icon="ph:book-open" width={11} />
            {assignment.subject}
          </span>
        </div>

        {assignment.submissionFileName && isSubmitted && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            <span className="assign-file-chip">
              <Icon icon="ph:file" width={11} />
              {assignment.submissionFileName}
            </span>
          </div>
        )}

        {isOverdue && (
          <div className="assign-overdue-panel">
            <Icon icon="ph:warning-fill" width={16} />
            Overdue by {Math.abs(days)} day{Math.abs(days) === 1 ? '' : 's'} — Submit as soon as
            possible
          </div>
        )}

        {isReturned && (
          <div className="assign-inset-panel">
            <div style={{ fontSize: 12, fontWeight: 500, color: '#d97706' }}>
              Returned for revision
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
              Revise and resubmit when ready
            </div>
          </div>
        )}

        {isSubmitted && (
          <div className="assign-inset-panel">
            <div className="assign-submitted-panel">
              <div className="assign-submitted-dot" />
              <div>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#06b6d4' }}>
                  Waiting for grade
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  Submitted on {formatSubmittedAt(assignment.submittedAt)}
                </div>
              </div>
            </div>
          </div>
        )}

        {isGraded && assignment.grade && (
          <div className="assign-inset-panel">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: assignment.feedback ? 8 : 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  className="assign-grade-score"
                  style={{ background: `${gradeColor(percent)}15` }}
                >
                  {parsedGrade.score !== null ? (
                    <>
                      <span
                        className="assign-grade-letter"
                        style={{ fontSize: 18, color: gradeColor(percent) }}
                      >
                        {parsedGrade.score}
                      </span>
                      {parsedGrade.max !== null && (
                        <span
                          style={{
                            fontSize: 9,
                            color: gradeColor(percent),
                            opacity: 0.7,
                          }}
                        >
                          / {parsedGrade.max}
                        </span>
                      )}
                    </>
                  ) : (
                    <span
                      className="assign-grade-letter"
                      style={{ fontSize: 16, color: gradeColor(percent) }}
                    >
                      {parsedGrade.letter ?? assignment.grade}
                    </span>
                  )}
                </div>
                <div>
                  <div
                    className="assign-grade-letter"
                    style={{ color: gradeColor(percent) }}
                  >
                    {parsedGrade.percent !== null
                      ? gradeLetter(parsedGrade.percent)
                      : (parsedGrade.letter ?? 'Graded')}
                  </div>
                  {parsedGrade.percent !== null && (
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                      {parsedGrade.percent}% score
                    </div>
                  )}
                </div>
              </div>
              {parsedGrade.percent !== null && (
                <div className="assign-progress-bar">
                  <div
                    className="assign-progress-fill"
                    style={{
                      width: `${parsedGrade.percent}%`,
                      background: gradeColor(percent),
                    }}
                  />
                </div>
              )}
            </div>
            {assignment.feedback && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <Icon
                  icon="ph:chat-text"
                  width={13}
                  style={{ color: 'var(--text-faint)', marginTop: 1, flexShrink: 0 }}
                />
                <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {assignment.feedback}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="assign-card-footer">
        <button
          type="button"
          className="assign-action-btn"
          style={{ fontSize: 11, padding: '6px 12px' }}
          onClick={onView}
        >
          <Icon icon="ph:eye" width={13} />
          View
        </button>

        {showSubmit && onSubmit && (
          <button
            type="button"
            className="assign-action-btn primary"
            style={{ fontSize: 11, padding: '7px 16px' }}
            onClick={onSubmit}
          >
            <Icon icon="ph:paper-plane-tilt-fill" width={13} />
            Submit
          </button>
        )}

        {isGraded && (
          <button
            type="button"
            className="assign-action-btn"
            style={{ fontSize: 11, padding: '6px 12px' }}
            onClick={onView}
          >
            <Icon icon="ph:chat-text" width={13} />
            Feedback
          </button>
        )}

        {isSubmitted && (
          <span className="assign-action-btn disabled" style={{ fontSize: 11, padding: '6px 12px' }}>
            <Icon icon="ph:clock" width={13} />
            Awaiting
          </span>
        )}
      </div>
    </article>
  )
}
