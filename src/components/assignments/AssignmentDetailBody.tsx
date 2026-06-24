import { Icon } from '@iconify/react'
import type { Assignment } from '@/types/assignment'
import { AssignmentStatusBadge } from '@/components/assignments/AssignmentStatusBadge'
import {
  formatAssignmentDueDate,
  formatSubmittedAt,
  getAssignmentDisplayStatus,
  getSubjectColor,
  gradeColor,
  gradeLetter,
  parseGradeDisplay,
} from '@/utils/assignmentDisplay'
import { getSubmissionDownloadUrl } from '@/services/storage'

interface AssignmentDetailBodyProps {
  assignment: Assignment
  role: 'student' | 'parent' | 'tutor'
}

export function AssignmentDetailBody({ assignment, role }: AssignmentDetailBodyProps) {
  const displayStatus = getAssignmentDisplayStatus(assignment)
  const subjectColor = getSubjectColor(assignment.subject)
  const parsedGrade = parseGradeDisplay(assignment.grade)
  const dueDate = new Date(assignment.dueDate)

  const partyLabel =
    role === 'tutor'
      ? assignment.studentName
      : role === 'parent'
        ? `${assignment.studentName} · ${assignment.tutorName}`
        : assignment.tutorName

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div
            className="assign-subject-icon"
            style={{ width: 44, height: 44, background: subjectColor.gradient }}
          >
            <div className="assign-subject-dot" style={{ width: 12, height: 12, background: subjectColor.dot }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-primary)' }}>
              {assignment.title}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
              {assignment.subject} · {partyLabel}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <AssignmentStatusBadge status={displayStatus} />
        <span className="assign-detail-chip">
          <Icon icon="ph:book-open" width={11} />
          {assignment.subject}
        </span>
        <span
          className="assign-detail-chip"
          style={displayStatus === 'overdue' ? { color: '#f43f5e' } : undefined}
        >
          <Icon icon="ph:calendar" width={11} />
          Due {formatAssignmentDueDate(assignment.dueDate)}
          {dueDate.getHours() !== 0 || dueDate.getMinutes() !== 0
            ? ` at ${dueDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
            : ''}
        </span>
        <span className="assign-detail-chip">
          <Icon icon="ph:star" width={11} />
          {assignment.points} pts
        </span>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div className="assign-detail-section-label">Description</div>
        <p style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.7 }}>
          {assignment.description}
        </p>
      </div>

      {assignment.submissionFileUrl && (
        <div style={{ marginBottom: 20 }}>
          <div className="assign-detail-section-label">Your submission</div>
          <div className="assign-detail-file-row">
            <Icon icon="ph:file-text" width={18} style={{ color: 'var(--text-faint)' }} />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
              {assignment.submissionFileName ?? 'Submitted file'}
            </span>
            <a
              href={getSubmissionDownloadUrl(
                assignment.submissionFileUrl,
                assignment.submissionFileName,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="assign-action-btn"
              style={{ padding: '5px 10px', fontSize: 11 }}
            >
              <Icon icon="ph:download-simple" width={13} />
              Download
            </a>
          </div>
          {assignment.submittedAt && (
            <p style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 8 }}>
              Submitted on {formatSubmittedAt(assignment.submittedAt)}
            </p>
          )}
        </div>
      )}

      {displayStatus === 'submitted' && !assignment.grade && (
        <div className="assign-inset-panel" style={{ marginBottom: 20 }}>
          <div className="assign-submitted-panel">
            <div className="assign-submitted-dot" />
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#06b6d4' }}>
                Submitted on {formatSubmittedAt(assignment.submittedAt)}
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 6 }}>
                Your tutor is reviewing your submission. You&apos;ll be notified once it&apos;s
                graded.
              </p>
            </div>
          </div>
        </div>
      )}

      {assignment.grade && (
        <div className="assign-inset-panel" style={{ marginBottom: 20 }}>
          <div className="assign-detail-section-label" style={{ marginBottom: 12 }}>
            Grade
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 14 }}>
            <div
              className="assign-grade-score"
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: `${gradeColor(parsedGrade.percent)}15`,
              }}
            >
              {parsedGrade.score !== null ? (
                <>
                  <span
                    style={{ fontSize: 24, fontWeight: 700, color: gradeColor(parsedGrade.percent), lineHeight: 1 }}
                  >
                    {parsedGrade.score}
                  </span>
                  {parsedGrade.max !== null && (
                    <span style={{ fontSize: 10, color: gradeColor(parsedGrade.percent), opacity: 0.7 }}>
                      / {parsedGrade.max}
                    </span>
                  )}
                </>
              ) : (
                <span style={{ fontSize: 20, fontWeight: 700, color: gradeColor(parsedGrade.percent) }}>
                  {parsedGrade.letter ?? assignment.grade}
                </span>
              )}
            </div>
            <div>
              <div
                className="assign-grade-letter"
                style={{ fontSize: 28, color: gradeColor(parsedGrade.percent) }}
              >
                {parsedGrade.percent !== null ? gradeLetter(parsedGrade.percent) : assignment.grade}
              </div>
              {parsedGrade.percent !== null && (
                <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                  {parsedGrade.percent}% score
                </div>
              )}
            </div>
          </div>
          {parsedGrade.percent !== null && (
            <div className="assign-progress-bar" style={{ height: 8, width: '100%', marginBottom: 14 }}>
              <div
                className="assign-progress-fill"
                style={{
                  width: `${parsedGrade.percent}%`,
                  background: gradeColor(parsedGrade.percent),
                }}
              />
            </div>
          )}
          {assignment.feedback && (
            <div style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <div className="assign-detail-section-label" style={{ marginBottom: 6 }}>
                Tutor feedback
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.7 }}>
                {assignment.feedback}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
