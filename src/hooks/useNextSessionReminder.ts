import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  getParentAppointments,
  getStudentAppointments,
  getTutorAppointments,
} from '@/services/appointments'
import type { Appointment } from '@/types/appointment'
import { minutesUntilSession } from '@/utils/sessionVideo'

const REMINDER_WINDOW_MINUTES = 24 * 60

export function isSessionReminderCandidate(appointment: Appointment): boolean {
  if (appointment.status !== 'confirmed' && appointment.status !== 'pending') return false

  const minutes = minutesUntilSession(appointment.scheduledAt)
  if (minutes > REMINDER_WINDOW_MINUTES) return false

  const graceAfterEnd = appointment.durationMinutes + 15
  if (minutes < -graceAfterEnd) return false

  return true
}

export function useNextSessionReminder(): {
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
          .filter(isSessionReminderCandidate)
          .sort(
            (a, b) =>
              new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
          )[0]

        setSession(next ?? null)
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [profile])

  return { session, loading }
}

/** @deprecated Use useNextSessionReminder — kept for older imports. */
export function useNextVideoSession() {
  return useNextSessionReminder()
}
