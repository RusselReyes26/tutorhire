import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  getParentAppointments,
  getStudentAppointments,
  getTutorAppointments,
} from '@/services/appointments'
import type { Appointment } from '@/types/appointment'
import { supportsVideoSession } from '@/utils/sessionVideo'

export function useNextVideoSession(): {
  session: Appointment | null
  loading: boolean
} {
  const { profile } = useAuth()
  const [session, setSession] = useState<Appointment | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return

    async function load() {
      if (!profile) return
      setLoading(true)
      try {
        let appointments: Appointment[] = []
        if (profile.role === 'tutor') {
          appointments = await getTutorAppointments(profile.uid)
        } else if (profile.role === 'parent') {
          appointments = await getParentAppointments(profile.uid)
        } else if (profile.role === 'student') {
          appointments = await getStudentAppointments(profile.uid)
        }

        const next = appointments
          .filter((a) => supportsVideoSession(a))
          .filter((a) => new Date(a.scheduledAt).getTime() > Date.now() - 60 * 60 * 1000)
          .sort(
            (a, b) =>
              new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
          )[0]

        setSession(next ?? null)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [profile])

  return { session, loading }
}
