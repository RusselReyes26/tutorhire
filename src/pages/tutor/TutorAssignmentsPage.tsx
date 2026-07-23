import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { TutorAssignmentsView } from '@/components/assignments/TutorAssignmentsView'
import { useAuth } from '@/context/AuthContext'
import {
  createAssignmentsForStudents,
  getTutorAssignments,
  getTutorStudents,
} from '@/services/assignments'
import { getTutorProfile } from '@/services/tutors'
import type { Assignment } from '@/types/assignment'
import type { TutorProfile } from '@/types/tutor'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/assignments.css'

export function TutorAssignmentsPage() {
  const { profile } = useAuth()
  const location = useLocation()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [students, setStudents] = useState<Awaited<ReturnType<typeof getTutorStudents>>>([])
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (!profile) return
    setLoading(true)
    setError('')
    try {
      const [assignmentList, studentList, tutor] = await Promise.all([
        getTutorAssignments(profile.uid),
        getTutorStudents(profile.uid),
        getTutorProfile(profile.uid),
      ])
      setAssignments(assignmentList)
      setStudents(studentList)
      setTutorProfile(tutor)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    void loadData()
  }, [loadData, location.pathname])

  async function handleCreate(input: {
    title: string
    description: string
    subject: string
    dueDate: string
    points: number
    studentIds: string[]
    materialFileUrl?: string | null
    materialFileName?: string | null
  }) {
    if (!profile) return

    const selectedStudents = students.filter((student) => input.studentIds.includes(student.uid))
    if (selectedStudents.length === 0) return

    setCreating(true)
    setError('')

    try {
      await createAssignmentsForStudents(
        {
          tutorId: profile.uid,
          tutorName: profile.displayName,
          title: input.title,
          description: input.description,
          subject: input.subject,
          dueDate: input.dueDate,
          points: input.points,
          materialFileUrl: input.materialFileUrl ?? null,
          materialFileName: input.materialFileName ?? null,
        },
        selectedStudents,
      )
      setAssignments(await getTutorAssignments(profile.uid))
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
      throw err
    } finally {
      setCreating(false)
    }
  }

  if (!profile) return null

  return (
    <TutorAssignmentsView
      assignments={assignments}
      students={students}
      loading={loading}
      error={error}
      tutorProfile={tutorProfile}
      creating={creating}
      onCreate={handleCreate}
    />
  )
}
