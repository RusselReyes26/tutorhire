import { useCallback, useEffect, useState } from 'react'
import { LearnerAssignmentsView } from '@/components/assignments/LearnerAssignmentsView'
import { useAuth } from '@/context/AuthContext'
import { getStudentAssignments } from '@/services/assignments'
import type { Assignment } from '@/types/assignment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/assignments.css'

export function StudentAssignmentsPage() {
  const { profile } = useAuth()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAssignments = useCallback(async () => {
    if (!profile) return
    setLoading(true)
    setError('')
    try {
      setAssignments(await getStudentAssignments(profile.uid))
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    loadAssignments()
  }, [loadAssignments])

  function handleAssignmentUpdated(updated: Assignment) {
    setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
  }

  if (!profile) return null

  return (
    <LearnerAssignmentsView
      assignments={assignments}
      loading={loading}
      error={error}
      uiVariant="student"
      dashboardPath="/student"
      detailPathFor={(id) => `/student/assignments/${id}`}
      subtitleFor={(assignment) => `${assignment.subject} · ${assignment.tutorName}`}
      role="student"
      studentUid={profile.uid}
      onAssignmentUpdated={handleAssignmentUpdated}
      emptyTitle="No assignments yet"
      emptyDescription="Your tutor will assign work here when ready."
    />
  )
}
