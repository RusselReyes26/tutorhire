import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { useAuth } from '@/context/AuthContext'
import { listAllAssignmentsForAdmin, deleteAssignment } from '@/services/assignments'
import { recordAdminAuditEvent } from '@/services/adminAuditEvents'
import { getSubmissionDownloadUrl } from '@/services/storage'
import type { Assignment } from '@/types/assignment'
import {
  daysUntilDue,
  formatAssignmentDueDate,
  formatAssignmentScore,
  formatSubmittedAt,
  getAssignmentDisplayStatus,
  getAssignmentGradePercent,
  getSubjectColor,
  getSubjectIcon,
  gradeColor,
  gradeLetter,
  type AssignmentDisplayStatus,
} from '@/utils/assignmentDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/admin-assignments.css'

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'graded', label: 'Graded' },
  { value: 'pending', label: 'Pending' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'returned', label: 'Returned' },
]

const STATUS_META: Record<
  AssignmentDisplayStatus,
  { label: string; icon: string; accent: string; pill: string }
> = {
  overdue: {
    label: 'Overdue',
    icon: 'ph:warning-circle',
    accent: 'admin-assign-accent-overdue',
    pill: 'admin-assign-status-overdue',
  },
  graded: {
    label: 'Graded',
    icon: 'ph:check-circle',
    accent: 'admin-assign-accent-graded',
    pill: 'admin-assign-status-graded',
  },
  pending: {
    label: 'Pending',
    icon: 'ph:clock',
    accent: 'admin-assign-accent-pending',
    pill: 'admin-assign-status-pending',
  },
  submitted: {
    label: 'Submitted',
    icon: 'ph:paper-plane-tilt',
    accent: 'admin-assign-accent-submitted',
    pill: 'admin-assign-status-submitted',
  },
  returned: {
    label: 'Returned',
    icon: 'ph:arrow-u-up-left',
    accent: 'admin-assign-accent-pending',
    pill: 'admin-assign-status-pending',
  },
}

function ringColor(pct: number): string {
  if (pct >= 90) return '#10b981'
  if (pct >= 75) return '#06b6d4'
  if (pct >= 60) return '#f59e0b'
  return '#f43f5e'
}

function letterClass(letter: string): string {
  const base = letter.charAt(0).toUpperCase()
  if (base === 'A' || base === 'B' || base === 'C' || base === 'D' || base === 'F') {
    return `admin-assign-letter-${base}`
  }
  return 'admin-assign-letter-C'
}

export function AdminAssignmentsView() {
  const { showToast } = useAdminShell()
  const { profile } = useAuth()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [courseFilter, setCourseFilter] = useState('all')
  const [selected, setSelected] = useState<Assignment | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setAssignments(await listAllAssignmentsForAdmin())
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const courses = useMemo(() => {
    const seen = new Set<string>()
    for (const assignment of assignments) {
      const subject = assignment.subject.trim()
      if (subject) seen.add(subject)
    }
    return [...seen].sort((a, b) => a.localeCompare(b))
  }, [assignments])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assignments.filter((assignment) => {
      const displayStatus = getAssignmentDisplayStatus(assignment)
      if (statusFilter !== 'all' && displayStatus !== statusFilter) return false
      if (courseFilter !== 'all' && assignment.subject !== courseFilter) return false
      if (!q) return true
      const haystack = [
        assignment.title,
        assignment.subject,
        assignment.studentName,
        assignment.tutorName,
        assignment.id,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [assignments, search, statusFilter, courseFilter])

  const stats = useMemo(() => {
    let overdue = 0
    let graded = 0
    let pending = 0
    for (const assignment of assignments) {
      const status = getAssignmentDisplayStatus(assignment)
      if (status === 'overdue') overdue += 1
      else if (status === 'graded') graded += 1
      else if (status === 'pending' || status === 'submitted' || status === 'returned') pending += 1
    }
    return { total: assignments.length, overdue, graded, pending }
  }, [assignments])

  function exportCsv() {
    if (filtered.length === 0) {
      showToast('No assignments to export.', 'ph:warning')
      return
    }
    const header = [
      'Title',
      'Subject',
      'Student',
      'Tutor',
      'Status',
      'Due',
      'Score',
      'Max',
      'Feedback',
    ]
    const rows = filtered.map((assignment) => {
      const status = getAssignmentDisplayStatus(assignment)
      return [
        assignment.title,
        assignment.subject,
        assignment.studentName,
        assignment.tutorName,
        status,
        formatAssignmentDueDate(assignment.dueDate),
        assignment.score ?? '',
        assignment.maxScore ?? assignment.points,
        assignment.feedback ?? '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',')
    })
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tutorhire-assignments-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    showToast('Assignments exported.', 'ph:download-simple')
  }

  async function confirmDelete() {
    if (!deleteTarget || !profile) return
    setDeleting(true)
    try {
      const targetLabel = `${deleteTarget.title} — ${deleteTarget.subject} (${deleteTarget.studentName})`
      await recordAdminAuditEvent({
        action: 'content.assignment.delete',
        actionLabel: 'Deleted assignment',
        actionCategory: 'content',
        severity: 'medium',
        target: targetLabel,
        detail: `Deleted assignment "${deleteTarget.title}" (${deleteTarget.subject}) for ${deleteTarget.studentName}, assigned by tutor ${deleteTarget.tutorName}.`,
        referenceId: deleteTarget.id,
        adminId: profile.uid,
      })
      await deleteAssignment(deleteTarget.id)
      setAssignments((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      if (selected?.id === deleteTarget.id) setSelected(null)
      showToast(`Deleted “${deleteTarget.title}”.`, 'ph:trash')
      setDeleteTarget(null)
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning-circle')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="admin-assign-page">
      <AdminPageHeader
        title="Assignments"
        subtitle="Review tutor-created assignments and student submissions across the platform."
        titleInfo={{
          title: 'Platform assignment oversight',
          description:
            'Admins can open any assignment to see the brief, materials, and what the student submitted. Creating, grading, and reminders stay with the assigned tutor.',
        }}
        actions={
          <>
            <button type="button" className="btn-ghost" onClick={exportCsv}>
              <Icon icon="ph:download-simple" width={14} />
              Export
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                void load().then(() => showToast('Assignments refreshed.', 'ph:arrows-clockwise'))
              }}
            >
              <Icon icon="ph:arrows-clockwise" width={13} />
              Refresh
            </button>
          </>
        }
      />

      <div className="admin-assign-stats admin-fade-in admin-fd2">
        <MetricCard
          label="Total"
          value={stats.total}
          icon="ph:clipboard-text-fill"
          iconColor="#06b6d4"
          iconBg="rgba(6,182,212,.1)"
          accent="#06b6d4"
          valueClass=""
        />
        <MetricCard
          label="Overdue"
          value={stats.overdue}
          icon="ph:warning-circle-fill"
          iconColor="#f43f5e"
          iconBg="rgba(244,63,94,.1)"
          accent="var(--danger-text, #e11d48)"
          valueClass="is-danger"
        />
        <MetricCard
          label="Graded"
          value={stats.graded}
          icon="ph:check-circle-fill"
          iconColor="#10b981"
          iconBg="rgba(16,185,129,.1)"
          accent="var(--success-text, #059669)"
          valueClass="is-success"
        />
        <MetricCard
          label="Pending"
          value={stats.pending}
          icon="ph:clock-fill"
          iconColor="#f59e0b"
          iconBg="rgba(245,158,11,.1)"
          accent="var(--warning-text, #d97706)"
          valueClass="is-warning"
        />
      </div>

      <div className="admin-assign-filters admin-fade-in admin-fd3">
        <div className="admin-assign-search">
          <Icon icon="ph:magnifying-glass" width={16} />
          <input
            type="search"
            placeholder="Search assignments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search assignments"
          />
        </div>
        <select
          className="admin-assign-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          {STATUS_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="admin-assign-select"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          aria-label="Filter by course"
        >
          <option value="all">All Courses</option>
          {courses.map((course) => (
            <option key={course} value={course}>
              {course}
            </option>
          ))}
        </select>
        <span className="admin-assign-count">
          {filtered.length} of {assignments.length}
        </span>
      </div>

      {loading && <LoadingSpinner label="Loading assignments..." size="sm" />}
      {error && <p className="admin-assign-error">{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <div className="admin-assign-empty admin-fade-in">
          <Icon icon="ph:clipboard-text" width={40} />
          <p>No assignments match your filters</p>
          <span>Try adjusting your search or filter criteria</span>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="admin-assign-grid admin-fade-in admin-fd4">
          {filtered.map((assignment) => (
            <AdminAssignmentCard
              key={assignment.id}
              assignment={assignment}
              onView={() => setSelected(assignment)}
              onDelete={() => setDeleteTarget(assignment)}
            />
          ))}
        </div>
      )}

      {selected && (
        <AdminAssignmentDetailModal
          assignment={selected}
          onClose={() => setSelected(null)}
          onDelete={() => {
            setDeleteTarget(selected)
            setSelected(null)
          }}
        />
      )}

      {deleteTarget && (
        <div
          className="admin-assign-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null)
          }}
        >
          <div
            className="admin-assign-modal admin-assign-modal--confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-assign-delete-title"
          >
            <div className="admin-assign-modal-head">
              <h3 id="admin-assign-delete-title" className="admin-assign-delete-title">
                <Icon icon="ph:warning-circle" width={20} />
                Delete assignment
              </h3>
              <button
                type="button"
                className="admin-assign-modal-close"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                aria-label="Close"
              >
                <Icon icon="ph:x" width={18} />
              </button>
            </div>
            <div className="admin-assign-delete-body">
              <p>
                Delete <strong>{deleteTarget.title}</strong> for{' '}
                <strong>{deleteTarget.studentName}</strong>? This permanently removes the
                assignment, any student submission, and tutor grade from the platform. This cannot
                be undone.
              </p>
            </div>
            <div className="admin-assign-modal-footer">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-assign-delete-confirm"
                onClick={() => void confirmDelete()}
                disabled={deleting}
              >
                <Icon icon="ph:trash" width={14} />
                {deleting ? 'Deleting…' : 'Delete assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function MetricCard({
  label,
  value,
  icon,
  iconColor,
  iconBg,
  accent,
  valueClass,
}: {
  label: string
  value: number
  icon: string
  iconColor: string
  iconBg: string
  accent: string
  valueClass: string
}) {
  return (
    <div className="admin-assign-metric">
      <div className="admin-assign-metric-accent" style={{ background: accent }} />
      <div className="admin-assign-metric-top">
        <div className="admin-assign-metric-icon" style={{ background: iconBg }}>
          <Icon icon={icon} width={16} style={{ color: iconColor }} />
        </div>
        <span>{label}</span>
      </div>
      <div className={`admin-assign-metric-value ${valueClass}`}>{value}</div>
    </div>
  )
}

function AdminAssignmentCard({
  assignment,
  onView,
  onDelete,
}: {
  assignment: Assignment
  onView: () => void
  onDelete: () => void
}) {
  const displayStatus = getAssignmentDisplayStatus(assignment)
  const meta = STATUS_META[displayStatus]
  const subjectColor = getSubjectColor(assignment.subject)
  const subjectIcon = getSubjectIcon(assignment.subject)
  const studentAvatar = getAvatarStyle(assignment.studentId || assignment.studentName)
  const days = daysUntilDue(assignment.dueDate)
  const overdueDays = Math.abs(Math.min(days, 0))
  const percent = getAssignmentGradePercent(assignment)
  const letter = gradeLetter(percent)
  const maxScore = assignment.maxScore ?? assignment.points
  const circumference = 2 * Math.PI * 18
  const ringOffset =
    percent == null ? circumference : circumference - (percent / 100) * circumference
  const color = percent == null ? '#94a3b8' : ringColor(percent)

  return (
    <article className="admin-assign-card">
      <div className={`admin-assign-card-accent ${meta.accent}`} />

      <div className="admin-assign-card-body">
        <div className="admin-assign-card-top">
          <span
            className="admin-assign-subject"
            style={{
              background: `${subjectColor.color}18`,
              color: subjectColor.color,
              borderColor: `${subjectColor.color}25`,
            }}
          >
            <Icon icon={subjectIcon} width={11} />
            {assignment.subject || 'General'}
          </span>
          <span className={`admin-assign-status ${meta.pill}`}>
            <Icon icon={meta.icon} width={10} />
            {meta.label}
          </span>
        </div>

        <h3 className="admin-assign-card-title">{assignment.title}</h3>

        {assignment.description.trim() ? (
          <p className="admin-assign-card-excerpt">{assignment.description.trim()}</p>
        ) : null}

        <div className="admin-assign-student-row">
          <div
            className="admin-assign-student-avatar"
            style={{ background: studentAvatar.background, color: studentAvatar.color }}
          >
            {getInitials(assignment.studentName)}
          </div>
          <div className="admin-assign-student-name">{assignment.studentName}</div>
          <div className="admin-assign-due">
            <Icon icon="ph:calendar-blank" width={12} />
            {formatAssignmentDueDate(assignment.dueDate)}
          </div>
        </div>

        <div className="admin-assign-tutor-line">
          Tutor <span>{assignment.tutorName}</span>
        </div>

        {displayStatus === 'overdue' && (
          <div className="admin-assign-overdue-strip">
            <Icon icon="ph:warning-fill" width={14} />
            <span>
              Overdue by {overdueDays} day{overdueDays === 1 ? '' : 's'} — student has not submitted
            </span>
          </div>
        )}
      </div>

      <div className="admin-assign-card-footer">
        {displayStatus === 'graded' && percent != null && typeof assignment.score === 'number' ? (
          <div className="admin-assign-grade-block">
            <div className="admin-assign-mini-ring">
              <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden>
                <circle className="admin-assign-ring-bg" cx="24" cy="24" r="18" />
                <circle
                  className="admin-assign-ring-fill"
                  cx="24"
                  cy="24"
                  r="18"
                  style={{
                    stroke: color,
                    strokeDasharray: circumference,
                    strokeDashoffset: ringOffset,
                  }}
                />
              </svg>
              <div className="admin-assign-ring-text" style={{ color }}>
                {percent}%
              </div>
            </div>
            <div>
              <div className="admin-assign-score">
                {assignment.score}
                <span> / {maxScore}</span>
              </div>
              <div className="admin-assign-grade-meta">
                <div className={`admin-assign-letter ${letterClass(letter)}`}>{letter}</div>
                {assignment.feedback ? (
                  <span className="admin-assign-feedback">“{assignment.feedback}”</span>
                ) : null}
              </div>
            </div>
          </div>
        ) : displayStatus === 'submitted' ? (
          <FooterHint
            icon="ph:paper-plane-tilt-fill"
            tone="info"
            title="Awaiting tutor grade"
            subtitle={
              assignment.submittedAt
                ? `Submitted ${formatSubmittedAt(assignment.submittedAt)}`
                : 'Submitted — waiting on tutor'
            }
          />
        ) : displayStatus === 'overdue' ? (
          <FooterHint
            icon="ph:warning-fill"
            tone="danger"
            title="Overdue"
            subtitle={`Due ${formatAssignmentDueDate(assignment.dueDate)}`}
          />
        ) : (
          <FooterHint
            icon="ph:clock-fill"
            tone="warning"
            title={displayStatus === 'returned' ? 'Returned for resubmit' : 'Not yet submitted'}
            subtitle={`Due ${formatAssignmentDueDate(assignment.dueDate)}`}
          />
        )}

        <div className="admin-assign-actions">
          <button type="button" className="admin-assign-action" onClick={onView}>
            <Icon icon="ph:eye" width={13} />
            View
          </button>
          <button
            type="button"
            className="admin-assign-action is-danger"
            onClick={onDelete}
            title="Delete assignment"
          >
            <Icon icon="ph:trash" width={13} />
            Delete
          </button>
        </div>
      </div>
    </article>
  )
}

function AdminAssignmentDetailModal({
  assignment,
  onClose,
  onDelete,
}: {
  assignment: Assignment
  onClose: () => void
  onDelete: () => void
}) {
  const displayStatus = getAssignmentDisplayStatus(assignment)
  const meta = STATUS_META[displayStatus]
  const subjectColor = getSubjectColor(assignment.subject)
  const percent = getAssignmentGradePercent(assignment)
  const scoreLabel = formatAssignmentScore(assignment)
  const dueDate = new Date(assignment.dueDate)
  const hasSubmission = Boolean(assignment.submissionFileUrl || assignment.submissionNotes)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="admin-assign-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="admin-assign-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Assignment: ${assignment.title}`}
      >
        <div className="admin-assign-modal-head">
          <div className="admin-assign-modal-head-main">
            <span
              className="admin-assign-subject"
              style={{
                background: `${subjectColor.color}18`,
                color: subjectColor.color,
                borderColor: `${subjectColor.color}25`,
              }}
            >
              {assignment.subject || 'General'}
            </span>
            <span className={`admin-assign-status ${meta.pill}`}>
              <Icon icon={meta.icon} width={10} />
              {meta.label}
            </span>
          </div>
          <button
            type="button"
            className="admin-assign-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={18} />
          </button>
        </div>

        <h2 className="admin-assign-modal-title">{assignment.title}</h2>
        <p className="admin-assign-modal-parties">
          Student <strong>{assignment.studentName}</strong>
          <span aria-hidden> · </span>
          Tutor <strong>{assignment.tutorName}</strong>
        </p>

        <div className="admin-assign-modal-chips">
          <span className="admin-assign-modal-chip">
            <Icon icon="ph:calendar" width={12} />
            Due {formatAssignmentDueDate(assignment.dueDate)}
            {dueDate.getHours() !== 0 || dueDate.getMinutes() !== 0
              ? ` at ${dueDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
              : ''}
          </span>
          <span className="admin-assign-modal-chip">
            <Icon icon="ph:star" width={12} />
            {assignment.points} pts
          </span>
        </div>

        <div className="admin-assign-modal-scroll">
          <section className="admin-assign-modal-section">
            <h3>What this assignment is about</h3>
            <p className="admin-assign-modal-body">
              {assignment.description.trim() || 'No description provided by the tutor.'}
            </p>
          </section>

          {assignment.materialFileUrl && (
            <section className="admin-assign-modal-section">
              <h3>Tutor materials</h3>
              <div className="admin-assign-file-row">
                <Icon icon="ph:paperclip" width={18} />
                <span>{assignment.materialFileName ?? 'Assignment file'}</span>
                <a
                  href={getSubmissionDownloadUrl(
                    assignment.materialFileUrl,
                    assignment.materialFileName,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-assign-file-link"
                >
                  <Icon icon="ph:download-simple" width={13} />
                  Open
                </a>
              </div>
            </section>
          )}

          <section className="admin-assign-modal-section">
            <h3>What the student submitted</h3>
            {hasSubmission ? (
              <>
                {assignment.submissionFileUrl && (
                  <div className="admin-assign-file-row">
                    <Icon icon="ph:file-text" width={18} />
                    <span>{assignment.submissionFileName ?? 'Submitted file'}</span>
                    <a
                      href={getSubmissionDownloadUrl(
                        assignment.submissionFileUrl,
                        assignment.submissionFileName,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-assign-file-link"
                    >
                      <Icon icon="ph:download-simple" width={13} />
                      Open
                    </a>
                  </div>
                )}
                {assignment.submissionNotes?.trim() ? (
                  <p className="admin-assign-modal-body admin-assign-modal-notes">
                    {assignment.submissionNotes.trim()}
                  </p>
                ) : null}
                {assignment.submittedAt && (
                  <p className="admin-assign-modal-muted">
                    Submitted {formatSubmittedAt(assignment.submittedAt)}
                  </p>
                )}
              </>
            ) : (
              <p className="admin-assign-modal-body">
                No submission yet
                {displayStatus === 'overdue' ? ' — this assignment is overdue.' : '.'}
              </p>
            )}
          </section>

          {assignment.status === 'graded' && scoreLabel && (
            <section className="admin-assign-modal-section">
              <h3>Tutor grade (read-only)</h3>
              <div className="admin-assign-modal-grade">
                <div
                  className="admin-assign-modal-score"
                  style={{
                    background: `${gradeColor(percent)}15`,
                    color: gradeColor(percent),
                  }}
                >
                  <strong>{assignment.score ?? scoreLabel}</strong>
                  {assignment.maxScore != null ? <span> / {assignment.maxScore}</span> : null}
                </div>
                <div>
                  <div className="admin-assign-modal-letter" style={{ color: gradeColor(percent) }}>
                    {gradeLetter(percent)}
                  </div>
                  {percent != null && (
                    <div className="admin-assign-modal-muted">{percent}% score</div>
                  )}
                </div>
              </div>
              {assignment.feedback?.trim() ? (
                <p className="admin-assign-modal-body admin-assign-modal-notes">
                  {assignment.feedback.trim()}
                </p>
              ) : null}
              {assignment.gradedAt && (
                <p className="admin-assign-modal-muted">
                  Graded by tutor {formatSubmittedAt(assignment.gradedAt)}
                </p>
              )}
            </section>
          )}

          {displayStatus === 'submitted' && (
            <p className="admin-assign-modal-note">
              Grading is handled by the tutor. Admins can review content here only.
            </p>
          )}
        </div>

        <div className="admin-assign-modal-footer">
          <button
            type="button"
            className="admin-assign-action is-danger"
            onClick={onDelete}
          >
            <Icon icon="ph:trash" width={13} />
            Delete
          </button>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

function FooterHint({
  icon,
  tone,
  title,
  subtitle,
}: {
  icon: string
  tone: 'info' | 'danger' | 'warning'
  title: string
  subtitle: string
}) {
  return (
    <div className="admin-assign-hint">
      <div className={`admin-assign-hint-icon is-${tone}`}>
        <Icon icon={icon} width={18} />
      </div>
      <div>
        <div className="admin-assign-hint-title">{title}</div>
        <div className="admin-assign-hint-sub">{subtitle}</div>
      </div>
    </div>
  )
}
