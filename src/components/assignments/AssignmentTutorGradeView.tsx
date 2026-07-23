import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AssignmentStatusBadge } from '@/components/assignments/AssignmentStatusBadge'
import { getSubmissionDownloadUrl } from '@/services/storage'
import type { Assignment } from '@/types/assignment'
import {
  formatAssignmentDueDate,
  formatSubmittedAt,
  getAssignmentDisplayStatus,
  getSubjectColor,
  gradeColor,
  gradeLetter,
} from '@/utils/assignmentDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { tutorStudentWorkspacePath } from '@/utils/profilePaths'
import { isAssignmentSubmitted } from '@/utils/tutorAssignmentDisplay'
import { ProfileNameLink } from '@/components/ProfileNameLink'

const CIRCLE_R = 38
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_R
const QUICK_PCTS = [0, 25, 50, 75, 100] as const

interface AssignmentTutorGradeViewProps {
  assignment: Assignment
  listPath: string
  dashboardPath: string
  score: string
  feedback: string
  submitting: boolean
  error: string
  message: string
  onScoreChange: (value: string) => void
  onFeedbackChange: (value: string) => void
  onGrade: (event: FormEvent) => void
  onReturn: () => void
}

interface HistoryItem {
  action: string
  time: string
  color: string
}

function buildHistory(assignment: Assignment): HistoryItem[] {
  const items: HistoryItem[] = []
  items.push({
    action: 'Created',
    time: formatSubmittedAt(assignment.createdAt),
    color: 'var(--text-muted)',
  })
  if (assignment.submittedAt) {
    items.push({
      action: 'Submitted',
      time: formatSubmittedAt(assignment.submittedAt),
      color: '#06b6d4',
    })
  }
  if (assignment.returnedAt) {
    items.push({
      action: 'Returned',
      time: formatSubmittedAt(assignment.returnedAt),
      color: '#f59e0b',
    })
  }
  if (assignment.gradedAt) {
    const scoreLabel =
      assignment.score !== null && assignment.maxScore !== null
        ? `${assignment.score}/${assignment.maxScore}`
        : assignment.grade ?? 'Graded'
    items.push({
      action: scoreLabel,
      time: formatSubmittedAt(assignment.gradedAt),
      color: '#10b981',
    })
  }
  return items
}

function letterBadgeClass(letter: string): string {
  const key = letter.replace('+', '').replace('—', 'F')
  if (key === 'A' || key === 'B' || key === 'C' || key === 'D' || key === 'F') {
    return `assign-letter-badge letter-${key}`
  }
  return 'assign-letter-badge letter-C'
}

export function AssignmentTutorGradeView({
  assignment,
  listPath,
  dashboardPath,
  score,
  feedback,
  submitting,
  error,
  message,
  onScoreChange,
  onFeedbackChange,
  onGrade,
  onReturn,
}: AssignmentTutorGradeViewProps) {
  const maxScore = assignment.points
  const numericScore = score === '' || Number.isNaN(Number(score)) ? null : Number(score)
  const previewPercent =
    numericScore === null || maxScore <= 0
      ? null
      : Math.round((Math.min(Math.max(numericScore, 0), maxScore) / maxScore) * 100)
  const previewLetter = gradeLetter(previewPercent)
  const previewColor = gradeColor(previewPercent)
  const offset =
    previewPercent === null
      ? CIRCUMFERENCE
      : CIRCUMFERENCE - (previewPercent / 100) * CIRCUMFERENCE

  const displayStatus = getAssignmentDisplayStatus(assignment)
  const subjectColor = getSubjectColor(assignment.subject)
  const studentAvatar = getAvatarStyle(assignment.studentName)
  const history = useMemo(() => buildHistory(assignment), [assignment])
  const canReturn = isAssignmentSubmitted(assignment)
  const dueDate = new Date(assignment.dueDate)
  const description = assignment.description?.trim() ?? ''
  const [animatedOffset, setAnimatedOffset] = useState(CIRCUMFERENCE)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setAnimatedOffset(offset))
    return () => window.cancelAnimationFrame(frame)
  }, [offset])

  function setQuickPercent(pct: number) {
    onScoreChange(String(Math.round((maxScore * pct) / 100)))
  }

  return (
    <div className="assign-grade-page">
      <div className="assign-page-header assign-grade-header">
        <div className="assign-page-breadcrumb">
          <Link to={dashboardPath} className="assign-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <Link to={listPath} className="assign-page-breadcrumb-muted">
            Assignments
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="assign-page-breadcrumb-active">Grade</span>
        </div>

        <div className="assign-grade-page-head">
          <div className="assign-grade-head-main">
            <div className="assign-grade-title-row">
              <h1 className="tutor-page-title">{assignment.title}</h1>
              <AssignmentStatusBadge status={displayStatus} />
            </div>

            <div className="assign-grade-meta-line">
              <span
                className="assign-grade-student-chip"
                style={{ background: studentAvatar.background, color: studentAvatar.color }}
              >
                <span className="assign-grade-student-init">{getInitials(assignment.studentName)}</span>
                <ProfileNameLink to={tutorStudentWorkspacePath(assignment.studentId)}>
                  {assignment.studentName}
                </ProfileNameLink>
              </span>
              <span
                className="assign-grade-subject-pill"
                style={{
                  background: `${subjectColor.color}14`,
                  color: subjectColor.color,
                  borderColor: `${subjectColor.color}22`,
                }}
              >
                <Icon icon="ph:book-open" width={12} />
                {assignment.subject}
              </span>
              <span className="assign-grade-meta-item">
                Due {formatAssignmentDueDate(assignment.dueDate)}
                {dueDate.getHours() !== 0 || dueDate.getMinutes() !== 0
                  ? ` · ${dueDate.toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}`
                  : ''}
              </span>
              <span className="assign-grade-meta-item">
                Max <span className="assign-grade-mono">{maxScore}</span>
              </span>
            </div>

            {description ? <p className="assign-grade-desc">{description}</p> : null}

            {assignment.materialFileUrl && (
              <a
                href={getSubmissionDownloadUrl(
                  assignment.materialFileUrl,
                  assignment.materialFileName,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="assign-action-btn assign-grade-materials-link"
              >
                <Icon icon="ph:paperclip" width={13} />
                {assignment.materialFileName ?? 'Materials'}
              </a>
            )}
          </div>

          <Link to={listPath} className="assign-action-btn">
            <Icon icon="ph:arrow-left" width={14} />
            Back
          </Link>
        </div>
      </div>

      <div className="glass-card assign-grade-section">
        <div className="assign-grade-section-head">
          <div className="assign-grade-section-title">
            <Icon icon="ph:file-doc" width={16} style={{ color: '#8b5cf6' }} />
            Student submission
          </div>
          {assignment.submittedAt && (
            <span className="assign-grade-submitted-at">
              {formatSubmittedAt(assignment.submittedAt)}
            </span>
          )}
        </div>

        {assignment.submissionFileUrl && (
          <div className="assign-detail-file-row" style={{ marginBottom: 12 }}>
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

        <div className="assign-submission-content">
          {assignment.submissionNotes?.trim() ||
            (assignment.submissionFileUrl
              ? 'File attached — open the download above to review.'
              : 'No submission content yet.')}
        </div>
      </div>

      <form className="glass-card assign-grade-section assign-grade-combined" onSubmit={onGrade}>
        <div className="assign-grade-section-title">
          <Icon icon="ph:pencil-simple-line" width={16} style={{ color: '#06b6d4' }} />
          {assignment.status === 'graded' ? 'Update grade' : 'Grade submission'}
          {assignment.gradedAt && (
            <span className="assign-grade-graded-at">
              <Icon icon="ph:clock" width={11} />
              Graded {formatSubmittedAt(assignment.gradedAt)}
            </span>
          )}
        </div>

        <div className="assign-grade-score-row">
          <div className="assign-grade-circle">
            <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden>
              <circle className="assign-grade-circle-bg" cx="44" cy="44" r={CIRCLE_R} />
              <circle
                className="assign-grade-circle-fill"
                cx="44"
                cy="44"
                r={CIRCLE_R}
                style={{
                  stroke: previewColor,
                  strokeDasharray: CIRCUMFERENCE,
                  strokeDashoffset: animatedOffset,
                }}
              />
            </svg>
            <div className="assign-grade-circle-text">
              <div className="assign-grade-circle-score" style={{ color: previewColor }}>
                {numericScore ?? '—'}
              </div>
              <div className="assign-grade-circle-pct">
                {previewPercent === null ? '—' : `${previewPercent}%`}
              </div>
            </div>
          </div>

          <div className={letterBadgeClass(previewLetter)}>{previewLetter}</div>

          <div className="assign-grade-score-controls">
            <label htmlFor="tutor-grade-score" className="assign-field-label">
              Score
            </label>
            <div className="assign-score-input-group">
              <input
                id="tutor-grade-score"
                type="number"
                min={0}
                max={maxScore}
                step="any"
                required
                value={score}
                onChange={(e) => onScoreChange(e.target.value)}
                className="assign-score-input"
              />
              <span className="assign-score-separator">/</span>
              <span className="assign-score-max">{maxScore}</span>
            </div>
            <div className="assign-quick-grades">
              {QUICK_PCTS.map((pct) => {
                const target = Math.round((maxScore * pct) / 100)
                const active = numericScore === target
                return (
                  <button
                    key={pct}
                    type="button"
                    className={`assign-quick-grade${active ? ' active' : ''}`}
                    onClick={() => setQuickPercent(pct)}
                  >
                    {pct}%
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="assign-grade-form-group">
          <label htmlFor="tutor-grade-feedback" className="assign-field-label">
            Feedback to student
          </label>
          <textarea
            id="tutor-grade-feedback"
            rows={3}
            value={feedback}
            onChange={(e) => onFeedbackChange(e.target.value)}
            placeholder="What did they do well? What should they improve?"
            className="assign-textarea"
          />
        </div>

        {error && <p className="assign-grade-alert is-error">{error}</p>}
        {message && <p className="assign-grade-alert is-success">{message}</p>}

        <div className="assign-grade-form-actions">
          <button type="submit" className="assign-grade-save-btn" disabled={submitting}>
            <Icon icon="ph:check-circle" width={15} />
            {submitting ? 'Saving…' : 'Save grade'}
          </button>
          {canReturn && (
            <button
              type="button"
              className="assign-action-btn"
              disabled={submitting}
              onClick={onReturn}
            >
              <Icon icon="ph:arrow-counter-clockwise" width={14} />
              Return for revision
            </button>
          )}
        </div>
      </form>

      <div className="assign-grade-activity">
        <span className="assign-grade-activity-label">
          <Icon icon="ph:clock-counter-clockwise" width={14} />
          Activity
        </span>
        <div className="assign-grade-activity-strip">
          {history.map((item, index) => (
            <div key={`${item.action}-${item.time}-${index}`} className="assign-activity-chip">
              <span className="assign-activity-dot" style={{ background: item.color }} />
              <span className="assign-activity-action">{item.action}</span>
              <span className="assign-activity-time">{item.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
