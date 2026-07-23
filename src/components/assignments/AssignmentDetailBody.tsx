import { Icon } from '@iconify/react'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import type { Assignment } from '@/types/assignment'
import { AssignmentStatusBadge } from '@/components/assignments/AssignmentStatusBadge'
import {
  formatAssignmentDueDate,
  formatAssignmentScore,
  formatSubmittedAt,
  getAssignmentDisplayStatus,
  getAssignmentGradePercent,
  getSubjectColor,
  gradeColor,
  gradeLetter,
} from '@/utils/assignmentDisplay'
import {
  parentChildWorkspacePath,
  tutorPublicProfilePath,
  tutorStudentWorkspacePath,
} from '@/utils/profilePaths'
import { getSubmissionDownloadUrl } from '@/services/storage'

interface AssignmentDetailBodyProps {
  assignment: Assignment
  role: 'student' | 'parent' | 'tutor'
}

export function AssignmentDetailBody({ assignment, role }: AssignmentDetailBodyProps) {
  const displayStatus = getAssignmentDisplayStatus(assignment)
  const subjectColor = getSubjectColor(assignment.subject)
  const percent = getAssignmentGradePercent(assignment)
  const scoreLabel = formatAssignmentScore(assignment)
  const dueDate = new Date(assignment.dueDate)

  const partyLine =
    role === 'tutor' ? (
      <ProfileNameLink to={tutorStudentWorkspacePath(assignment.studentId)}>
        {assignment.studentName}
      </ProfileNameLink>
    ) : role === 'parent' ? (
      <>
        <ProfileNameLink to={parentChildWorkspacePath(assignment.studentId)}>
          {assignment.studentName}
        </ProfileNameLink>
        {' · '}
        <ProfileNameLink to={tutorPublicProfilePath(assignment.tutorId)}>
          {assignment.tutorName}
        </ProfileNameLink>
      </>
    ) : (
      <ProfileNameLink to={tutorPublicProfilePath(assignment.tutorId)}>
        {assignment.tutorName}
      </ProfileNameLink>
    )

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div
            className="assign-subject-icon"
            style={{ width: 44, height: 44, background: subjectColor.gradient }}
          >
            <div
              className="assign-subject-dot"
              style={{ width: 12, height: 12, background: subjectColor.dot }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-primary)' }}>
              {assignment.title}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
              {assignment.subject} · {partyLine}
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

      {assignment.materialFileUrl && (
        <div style={{ marginBottom: 20 }}>
          <div className="assign-detail-section-label">Tutor materials</div>
          <div className="assign-detail-file-row">
            <Icon icon="ph:paperclip" width={18} style={{ color: 'var(--text-faint)' }} />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
              {assignment.materialFileName ?? 'Assignment file'}
            </span>
            <a
              href={getSubmissionDownloadUrl(
                assignment.materialFileUrl,
                assignment.materialFileName,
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
        </div>
      )}

      {(assignment.submissionFileUrl || assignment.submissionNotes) && (
        <div style={{ marginBottom: 20 }}>
          <div className="assign-detail-section-label">
            {role === 'tutor' ? 'Student submission' : 'Your submission'}
          </div>
          {assignment.submissionFileUrl && (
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
          )}
          {assignment.submissionNotes && (
            <p
              style={{
                fontSize: 13,
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
                marginTop: assignment.submissionFileUrl ? 10 : 0,
                whiteSpace: 'pre-wrap',
              }}
            >
              {assignment.submissionNotes}
            </p>
          )}
          {assignment.submittedAt && (
            <p style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 8 }}>
              Submitted on {formatSubmittedAt(assignment.submittedAt)}
            </p>
          )}
        </div>
      )}

      {displayStatus === 'returned' && (
        <div className="assign-inset-panel" style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#d97706' }}>
            Returned for revision
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 6 }}>
            Your tutor asked you to revise and resubmit this assignment.
          </p>
          {assignment.feedback && (
            <p
              style={{
                fontSize: 13,
                color: 'var(--text-tertiary)',
                lineHeight: 1.7,
                marginTop: 10,
              }}
            >
              {assignment.feedback}
            </p>
          )}
        </div>
      )}

      {displayStatus === 'submitted' && (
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

      {assignment.status === 'graded' && scoreLabel && (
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
                background: `${gradeColor(percent)}15`,
              }}
            >
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  color: gradeColor(percent),
                  lineHeight: 1,
                }}
              >
                {assignment.score ?? scoreLabel}
              </span>
              {assignment.maxScore !== null && (
                <span style={{ fontSize: 10, color: gradeColor(percent), opacity: 0.7 }}>
                  / {assignment.maxScore}
                </span>
              )}
            </div>
            <div>
              <div
                className="assign-grade-letter"
                style={{ fontSize: 28, color: gradeColor(percent) }}
              >
                {gradeLetter(percent)}
              </div>
              {percent !== null && (
                <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                  {percent}% score
                </div>
              )}
            </div>
          </div>
          {percent !== null && (
            <div
              className="assign-progress-bar"
              style={{ height: 8, width: '100%', marginBottom: 14 }}
            >
              <div
                className="assign-progress-fill"
                style={{
                  width: `${percent}%`,
                  background: gradeColor(percent),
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
          {assignment.gradedAt && (
            <p style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 10 }}>
              Graded on {formatSubmittedAt(assignment.gradedAt)}
            </p>
          )}
        </div>
      )}
    </>
  )
}
