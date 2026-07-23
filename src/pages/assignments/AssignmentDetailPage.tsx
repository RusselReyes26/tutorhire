import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AssignmentDetailBody } from '@/components/assignments/AssignmentDetailBody'
import { AssignmentSubmitForm } from '@/components/assignments/AssignmentSubmitForm'
import { AssignmentTutorGradeView } from '@/components/assignments/AssignmentTutorGradeView'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useUiVariant } from '@/hooks/useUiVariant'
import { isElevatedVariant, shellPrefix } from '@/types/ui'
import {
  getAssignment,
  gradeAssignment,
  returnAssignment,
} from '@/services/assignments'
import { isStudentLinked } from '@/services/parents'
import type { Assignment } from '@/types/assignment'
import { canSubmitAssignment } from '@/utils/assignmentDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { isAssignmentSubmitted } from '@/utils/tutorAssignmentDisplay'
import '@/styles/assignments.css'

export function AssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()
  const { profile } = useAuth()
  const uiVariant = useUiVariant()
  const shellName = shellPrefix(uiVariant)
  const elevated = isElevatedVariant(uiVariant)
  const [assignment, setAssignment] = useState<Assignment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [score, setScore] = useState('')
  const [feedback, setFeedback] = useState('')

  const isTutor = profile?.role === 'tutor'
  const isParent = profile?.role === 'parent'
  const isStudent = profile?.role === 'student'
  const listPath = isTutor
    ? '/tutor/assignments'
    : isParent
      ? '/parent/assignments'
      : '/student/assignments'
  const dashboardPath = isTutor ? '/tutor' : isParent ? '/parent' : '/student'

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
        setScore(
          data.score !== null
            ? String(data.score)
            : data.grade
              ? String(data.grade).split('/')[0] ?? ''
              : '',
        )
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
      await gradeAssignment(assignment.id, {
        score: Number(score),
        maxScore: assignment.points,
        feedback,
      })
      const updated = await getAssignment(assignment.id)
      setAssignment(updated)
      setMessage('Grade saved successfully.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReturn() {
    if (!assignment) return
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await returnAssignment(assignment.id, feedback)
      const updated = await getAssignment(assignment.id)
      setAssignment(updated)
      setMessage('Assignment returned for revision.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading..." size="sm" variant={uiVariant} />
  }

  if ((error && !assignment) || !assignment) {
    const text = error || 'Assignment not found.'
    return (
      <div className="assign-detail-page">
        <div className="assign-alert-warning">{text}</div>
        <Link to={listPath} className="assign-action-btn" style={{ marginTop: 4, display: 'inline-flex' }}>
          <Icon icon="ph:arrow-left" width={14} />
          Back to assignments
        </Link>
      </div>
    )
  }

  const role = isTutor ? 'tutor' : isParent ? 'parent' : 'student'
  const partyLabel = isTutor
    ? assignment.studentName
    : isParent
      ? `${assignment.studentName} · ${assignment.tutorName}`
      : assignment.tutorName
  const studentCanSubmit =
    isStudent && profile && canSubmitAssignment(assignment, 'student')
  const canGrade = isTutor && (isAssignmentSubmitted(assignment) || assignment.status === 'graded')

  if (isTutor && canGrade) {
    return (
      <AssignmentTutorGradeView
        assignment={assignment}
        listPath={listPath}
        dashboardPath={dashboardPath}
        score={score}
        feedback={feedback}
        submitting={submitting}
        error={error}
        message={message}
        onScoreChange={setScore}
        onFeedbackChange={setFeedback}
        onGrade={(event) => void handleGrade(event)}
        onReturn={() => void handleReturn()}
      />
    )
  }

  return (
    <div className="assign-detail-page">
      <div className={`${shellName ? `${shellName}-page-header ` : ''}assign-page-header`}>
        <div className="assign-page-breadcrumb">
          <Link to={dashboardPath} className="assign-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <Link to={listPath} className="assign-page-breadcrumb-muted">
            Assignments
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="assign-page-breadcrumb-active">{assignment.title}</span>
        </div>

        <h1 className={shellName ? `${shellName}-page-title` : 'assign-detail-fallback-title'}>
          {assignment.title}
        </h1>
        <p className="assign-page-subtitle">
          {assignment.subject} · {partyLabel}
        </p>
      </div>

      <div className={`${elevated ? 'glass-card ' : ''}assign-detail-panel`}>
        <AssignmentDetailBody assignment={assignment} role={role} />
      </div>

      {studentCanSubmit && profile && (
        <div className={`${elevated ? 'glass-card ' : ''}assign-detail-panel`}>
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
