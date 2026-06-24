import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AssignmentDetailBody } from '@/components/assignments/AssignmentDetailBody'
import { AssignmentSubmitForm } from '@/components/assignments/AssignmentSubmitForm'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/context/AuthContext'
import { useUiVariant } from '@/hooks/useUiVariant'
import { isElevatedVariant, shellClasses, shellPrefix } from '@/types/ui'
import { getAssignment, gradeAssignment } from '@/services/assignments'
import { isStudentLinked } from '@/services/parents'
import { getSubmissionDownloadUrl } from '@/services/storage'
import type { Assignment } from '@/types/assignment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { isAssignmentSubmitted } from '@/utils/tutorAssignmentDisplay'
import '@/styles/assignments.css'

export function AssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()
  const { profile } = useAuth()
  const uiVariant = useUiVariant()
  const shell = shellClasses(uiVariant)
  const shellName = shellPrefix(uiVariant)
  const elevated = isElevatedVariant(uiVariant)
  const learnerElevated = elevated && (uiVariant === 'student' || uiVariant === 'parent')
  const [assignment, setAssignment] = useState<Assignment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [grade, setGrade] = useState('')
  const [feedback, setFeedback] = useState('')

  const isTutor = profile?.role === 'tutor'
  const isParent = profile?.role === 'parent'
  const isStudent = profile?.role === 'student'
  const listPath = isTutor
    ? '/tutor/assignments'
    : isParent
      ? '/parent/assignments'
      : '/student/assignments'

  useEffect(() => {
    if (!assignmentId || !profile) return

    getAssignment(assignmentId)
      .then(async (data) => {
        if (!data) {
          setAssignment(null)
          return
        }

        if (isParent) {
          const allowed = await isStudentLinked(profile.uid, data.studentId)
          if (!allowed) {
            setError('You do not have access to this assignment.')
            setAssignment(null)
            return
          }
        }

        setAssignment(data)
        if (data.grade) setGrade(data.grade)
        if (data.feedback) setFeedback(data.feedback)
      })
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [assignmentId, profile, isParent])

  async function handleGrade(event: FormEvent) {
    event.preventDefault()
    if (!assignment) return

    setSubmitting(true)
    setError('')
    setMessage('')

    try {
      await gradeAssignment(assignment.id, grade.trim(), feedback.trim())
      const updated = await getAssignment(assignment.id)
      setAssignment(updated)
      setMessage('Grade saved successfully.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading..." size="sm" variant={uiVariant} />
  }

  if (error && !assignment) {
    if (learnerElevated && shellName) {
      return (
        <>
          <div className={`${shellName}-alert-error`}>{error}</div>
          <Link to={listPath} className="assign-action-btn" style={{ marginTop: 16, display: 'inline-flex' }}>
            <Icon icon="ph:arrow-left" width={14} />
            Back to assignments
          </Link>
        </>
      )
    }
    return (
      <>
        <p className={elevated ? shell.alertError : 'text-sm text-red-600'}>{error}</p>
        <Link
          to={listPath}
          className={`mt-4 inline-block ${elevated ? shell.link : 'text-sm text-brand-600 hover:underline'}`}
        >
          ← Back to assignments
        </Link>
      </>
    )
  }

  if (!assignment) {
    if (learnerElevated && shellName) {
      return (
        <>
          <div className={`${shellName}-alert-error`}>Assignment not found.</div>
          <Link to={listPath} className="assign-action-btn" style={{ marginTop: 16, display: 'inline-flex' }}>
            <Icon icon="ph:arrow-left" width={14} />
            Back to assignments
          </Link>
        </>
      )
    }
    return (
      <>
        <p className={elevated ? shell.alertError : 'text-sm text-red-600'}>Assignment not found.</p>
        <Link
          to={listPath}
          className={`mt-4 inline-block ${elevated ? shell.link : 'text-sm text-brand-600 hover:underline'}`}
        >
          ← Back to assignments
        </Link>
      </>
    )
  }

  const role = isTutor ? 'tutor' : isParent ? 'parent' : 'student'
  const partyLabel = isTutor
    ? assignment.studentName
    : isParent
      ? `${assignment.studentName} · ${assignment.tutorName}`
      : assignment.tutorName

  if (learnerElevated && shellName) {
    return (
      <div className="assign-detail-page">
        <div className={`${shellName}-page-header assign-page-header`}>
          <div className="assign-page-breadcrumb">
            <Link to={isParent ? '/parent' : '/student'} className="assign-page-breadcrumb-muted">
              Dashboard
            </Link>
            <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
            <Link to={listPath} className="assign-page-breadcrumb-muted">
              Assignments
            </Link>
            <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
            <span className="assign-page-breadcrumb-active">{assignment.title}</span>
          </div>

          <h1 className={`${shellName}-page-title`}>{assignment.title}</h1>
          <p className="assign-page-subtitle">
            {assignment.subject} · {partyLabel}
          </p>
        </div>

        <div className="glass-card assign-detail-panel">
          <AssignmentDetailBody assignment={assignment} role={role} />
        </div>

        {isStudent && assignment.status === 'assigned' && profile && (
          <div className="glass-card assign-detail-panel">
            <AssignmentSubmitForm
              assignment={assignment}
              studentUid={profile.uid}
              showHeading={false}
              onSubmitted={setAssignment}
            />
          </div>
        )}
      </div>
    )
  }

  const dueDate = new Date(assignment.dueDate)
  const panel = elevated ? shell.panel : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'

  return (
    <>
      <PageHeader
        title={assignment.title}
        description={`${assignment.subject} · ${partyLabel}`}
        backTo={listPath}
        variant={uiVariant}
      />

      <div className={`mt-2 ${panel}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              className={
                elevated ? 'tutor-detail-section-title' : 'text-2xl font-bold text-slate-900'
              }
            >
              {assignment.title}
            </h2>
            <p className="mt-1 text-slate-600">
              {assignment.subject} · {partyLabel}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium capitalize text-slate-700">
            {assignment.status}
          </span>
        </div>

        <p className="mt-4 text-slate-700 leading-relaxed">{assignment.description}</p>

        <p className="mt-4 text-sm text-slate-500">
          Due:{' '}
          {dueDate.toLocaleString('en-PH', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </p>
      </div>

      {assignment.submissionFileUrl && (
        <div className={`mt-4 ${panel}`}>
          <h3 className="font-semibold text-slate-900">Submission</h3>
          <p className="mt-1 text-sm text-slate-600">{assignment.submissionFileName}</p>
          {assignment.submittedAt && (
            <p className="mt-1 text-xs text-slate-400">
              Submitted {new Date(assignment.submittedAt).toLocaleString('en-PH')}
            </p>
          )}
          <a
            href={getSubmissionDownloadUrl(
              assignment.submissionFileUrl,
              assignment.submissionFileName,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline"
          >
            Download file →
          </a>
        </div>
      )}

      {assignment.grade && (
        <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 p-6">
          <h3 className="font-semibold text-green-900">Grade: {assignment.grade}</h3>
          {assignment.feedback && (
            <p className="mt-2 text-sm text-green-800">{assignment.feedback}</p>
          )}
        </div>
      )}

      {isTutor && isAssignmentSubmitted(assignment) && (
        <form onSubmit={handleGrade} className={`mt-4 ${panel}`}>
          <h3
            className={
              elevated ? 'tutor-detail-section-title' : 'font-semibold text-slate-900'
            }
          >
            Grade submission
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="grade" className={shell.label}>
                Grade
              </label>
              <input
                id="grade"
                required
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="e.g. 95/100 or A"
                className={shell.input}
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="feedback" className={shell.label}>
              Feedback
            </label>
            <textarea
              id="feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Comments for the student..."
              className={shell.textarea}
            />
          </div>

          {error && (
            <p className={`mt-2 ${elevated ? shell.alertError : 'text-sm text-red-600'}`}>
              {error}
            </p>
          )}
          {message && (
            <p className={`mt-2 ${elevated ? shell.alertSuccess : 'text-sm text-green-600'}`}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={
              elevated
                ? 'btn-primary mt-4'
                : 'mt-4 rounded-lg bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60'
            }
          >
            {submitting ? 'Saving...' : 'Save grade'}
          </button>
        </form>
      )}

      {message && isTutor && assignment.status !== 'submitted' && (
        <p className="mt-4 text-sm text-green-600">{message}</p>
      )}
    </>
  )
}
