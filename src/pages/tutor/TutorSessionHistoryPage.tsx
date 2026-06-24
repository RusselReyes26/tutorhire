import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorSessionHistoryView } from '@/components/tutor/TutorSessionHistoryView'
import { useAuth } from '@/context/AuthContext'
import { getTutorAppointments } from '@/services/appointments'
import { getRatingsForAppointments } from '@/services/ratings'
import { canTutorViewStudentProfile } from '@/services/studentPrivacy'
import { getStudentProfile } from '@/services/students'
import {
  buildTutorSessionHistoryItems,
  type TutorSessionHistoryItem,
} from '@/utils/tutorSessionHistoryDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/tutor-session-history.css'

export function TutorSessionHistoryPage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const [items, setItems] = useState<TutorSessionHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const searchQuery = searchParams.get('q') ?? ''

  const loadData = useCallback(async () => {
    if (!profile) return

    setLoading(true)
    setError('')

    try {
      const appointments = await getTutorAppointments(profile.uid)
      const historyAppointments = appointments.filter(
        (appointment) =>
          appointment.status === 'completed' ||
          appointment.status === 'cancelled' ||
          appointment.status === 'declined',
      )

      const completedIds = historyAppointments
        .filter((appointment) => appointment.status === 'completed')
        .map((appointment) => appointment.id)

      const ratingsByAppointment = await getRatingsForAppointments(completedIds)

      const studentIds = [...new Set(historyAppointments.map((appointment) => appointment.studentId))]
      const gradeEntries = await Promise.all(
        studentIds.map(async (studentId) => {
          const canView = await canTutorViewStudentProfile(profile.uid, studentId)
          if (!canView) return [studentId, ''] as const
          const studentProfile = await getStudentProfile(studentId)
          return [studentId, studentProfile?.grade ?? ''] as const
        }),
      )

      const studentGrades = Object.fromEntries(gradeEntries)

      setItems(
        buildTutorSessionHistoryItems({
          appointments: historyAppointments,
          ratingsByAppointment,
          studentGrades,
        }),
      )
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    void loadData()
  }, [loadData])

  if (!profile) return null

  return (
    <TutorSessionHistoryView
      items={items}
      loading={loading}
      error={error}
      searchQuery={searchQuery}
    />
  )
}
