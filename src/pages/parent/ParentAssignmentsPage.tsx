import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LearnerAssignmentsView } from '@/components/assignments/LearnerAssignmentsView'
import { useAuth } from '@/context/AuthContext'
import { getAssignmentsForStudents } from '@/services/assignments'
import { getLinkedStudents, type LinkedStudent } from '@/services/parents'
import type { Assignment } from '@/types/assignment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/assignments.css'

export function ParentAssignmentsPage() {
  const { profile } = useAuth()
  const [students, setStudents] = useState<LinkedStudent[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!profile) return

    async function load() {
      if (!profile) return
      setLoading(true)
      setError('')
      try {
        const linked = await getLinkedStudents(profile.uid)
        setStudents(linked)
        setAssignments(await getAssignmentsForStudents(linked.map((s) => s.uid)))
      } catch (err) {
        setError(getFirebaseErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [profile])

  function handleAssignmentUpdated(updated: Assignment) {
    setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
  }

  if (!profile) return null

  const studentNameById = Object.fromEntries(students.map((s) => [s.uid, s.displayName]))

  return (
    <LearnerAssignmentsView
      assignments={assignments}
      loading={loading}
      error={error}
      uiVariant="parent"
      dashboardPath="/parent"
      detailPathFor={(id) => `/parent/assignments/${id}`}
      subtitleFor={(assignment) =>
        `${studentNameById[assignment.studentId] ?? assignment.studentName} · ${assignment.tutorName}`
      }
      role="parent"
      onAssignmentUpdated={handleAssignmentUpdated}
      emptyTitle={
        students.length === 0 ? 'No linked students' : 'No assignments for your children yet'
      }
      emptyDescription={
        students.length === 0
          ? 'Link a student account to monitor their assignments.'
          : 'Assignments from tutors will appear here.'
      }
      emptyAction={
        students.length === 0 ? (
          <Link
            to="/parent/children"
            className="assign-action-btn primary"
            style={{ marginTop: 20, display: 'inline-flex' }}
          >
            Manage children
          </Link>
        ) : undefined
      }
    />
  )
}
