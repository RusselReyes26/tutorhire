import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorStudentsView } from '@/components/tutor/TutorStudentsView'
import { useAuth } from '@/context/AuthContext'
import { getTutorAppointments } from '@/services/appointments'
import { getTutorAssignments } from '@/services/assignments'
import { getRatingsForAppointments } from '@/services/ratings'
import {
  canTutorViewStudentProfile,
  canTutorViewStudentProgress,
} from '@/services/studentPrivacy'
import { getStudentProfile, studentDisplayName } from '@/services/students'
import { getUserProfile } from '@/services/users'
import {
  buildTutorStudentSummaries,
  type TutorStudentSummary,
} from '@/utils/tutorStudentsDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/tutor-students.css'

export function TutorStudentsPage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const [students, setStudents] = useState<TutorStudentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const searchQuery = searchParams.get('q') ?? ''
  const selectedStudentId = searchParams.get('student')

  const loadData = useCallback(async () => {
    if (!profile) return

    setLoading(true)
    setError('')

    try {
      const [appointments, assignments] = await Promise.all([
        getTutorAppointments(profile.uid),
        getTutorAssignments(profile.uid),
      ])

      const activeAppointments = appointments.filter(
        (appointment) =>
          appointment.status === 'confirmed' || appointment.status === 'completed',
      )

      const studentIds = [
        ...new Set(activeAppointments.map((appointment) => appointment.studentId)),
      ]

      const completedIds = appointments
        .filter((appointment) => appointment.status === 'completed')
        .map((appointment) => appointment.id)

      const ratingsByAppointment = await getRatingsForAppointments(completedIds)

      const parentIds = [
        ...new Set(
          activeAppointments
            .map((appointment) => appointment.parentId)
            .filter((id): id is string => Boolean(id)),
        ),
      ]

      const parentProfiles = await Promise.all(parentIds.map((id) => getUserProfile(id)))
      const parentNames = Object.fromEntries(
        parentProfiles
          .filter((parent): parent is NonNullable<typeof parent> => Boolean(parent))
          .map((parent) => [parent.uid, parent.displayName]),
      )

      const profileEntries = await Promise.all(
        studentIds.map(async (studentId) => {
          const [userProfile, showProfile, showProgress] = await Promise.all([
            getUserProfile(studentId),
            canTutorViewStudentProfile(profile.uid, studentId),
            canTutorViewStudentProgress(studentId),
          ])

          const studentProfile = showProfile ? await getStudentProfile(studentId) : null
          const displayName =
            userProfile?.displayName ??
            (studentProfile ? studentDisplayName(studentProfile) : 'Student')

          return [
            studentId,
            {
              displayName,
              grade: showProfile && showProgress ? studentProfile?.grade ?? '' : '',
              location: showProfile ? studentProfile?.location ?? '' : '',
              phone: showProfile ? studentProfile?.phone ?? '' : '',
              canShowProfile: showProfile,
              canShowProgress: showProgress,
            },
          ] as const
        }),
      )

      const profiles = Object.fromEntries(profileEntries)

      setStudents(
        buildTutorStudentSummaries({
          tutorId: profile.uid,
          appointments,
          assignments,
          ratingsByAppointment,
          profiles,
          parentNames,
        }),
      )
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
      setStudents([])
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    void loadData()
  }, [loadData])

  if (!profile) return null

  return (
    <TutorStudentsView
      tutorId={profile.uid}
      students={students}
      loading={loading}
      error={error}
      searchQuery={searchQuery}
      initialStudentId={selectedStudentId}
    />
  )
}
