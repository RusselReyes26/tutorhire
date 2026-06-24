import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorEarningsView } from '@/components/tutor/TutorEarningsView'
import { useAuth } from '@/context/AuthContext'
import { getTutorAppointments } from '@/services/appointments'
import { getTutorProfile } from '@/services/tutors'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/tutor-earnings.css'

export function TutorEarningsPage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [tutor, setTutor] = useState<TutorProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const searchQuery = searchParams.get('q') ?? ''

  const loadData = useCallback(async () => {
    if (!profile) return

    setLoading(true)
    setError('')

    try {
      const [appointmentList, tutorProfile] = await Promise.all([
        getTutorAppointments(profile.uid),
        getTutorProfile(profile.uid),
      ])
      setAppointments(appointmentList)
      setTutor(tutorProfile)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
      setAppointments([])
      setTutor(null)
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    void loadData()
  }, [loadData])

  if (!profile) return null

  return (
    <TutorEarningsView
      appointments={appointments}
      tutor={tutor}
      loading={loading}
      error={error}
      searchQuery={searchQuery}
    />
  )
}
