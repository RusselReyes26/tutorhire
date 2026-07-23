import { useCallback, useEffect, useState } from 'react'
import { LearnerAppointmentsView } from '@/components/appointments/LearnerAppointmentsView'
import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import {
  getParentAppointments,
  getTutorBookedSlots,
  rescheduleAppointment,
  updateAppointmentStatus,
} from '@/services/appointments'
import { getTutorProfile } from '@/services/tutors'
import { expireUnpaidAppointmentsForUser } from '@/services/appointmentPayments'
import type { Appointment } from '@/types/appointment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { generateBookableSlots } from '@/utils/scheduling'
import '@/styles/appointments.css'

export function ParentAppointmentsPage() {
  const { profile } = useAuth()
  const showToast = useDashboardShellToast()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rescheduleSlotsByTutor, setRescheduleSlotsByTutor] = useState<
    Record<string, { value: string; label: string }[]>
  >({})
  const [tutorsById, setTutorsById] = useState<Record<string, Awaited<ReturnType<typeof getTutorProfile>>>>({})

  const loadAppointments = useCallback(async () => {
    if (!profile) return

    setLoading(true)
    setError('')

    try {
      if (profile) await expireUnpaidAppointmentsForUser(profile.uid)
      const loaded = await getParentAppointments(profile.uid)
      setAppointments(loaded)
      const tutorIds = [...new Set(loaded.map((a) => a.tutorId))]
      const tutors = await Promise.all(tutorIds.map((id) => getTutorProfile(id)))
      setTutorsById(
        Object.fromEntries(tutorIds.map((id, index) => [id, tutors[index] ?? null])),
      )
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    loadAppointments()
  }, [loadAppointments])

  useEffect(() => {
    if (!profile) return

    const tutorIds = [...new Set(appointments.map((a) => a.tutorId))]
    tutorIds.forEach((tutorId) => {
      loadRescheduleSlots(tutorId)
    })
  }, [appointments, profile])

  async function loadRescheduleSlots(tutorId: string) {
    if (rescheduleSlotsByTutor[tutorId]) return

    const tutor = await getTutorProfile(tutorId)
    if (!tutor) return

    const booked = await getTutorBookedSlots(tutorId)
    const slots = generateBookableSlots(tutor.availability, booked)
    setRescheduleSlotsByTutor((current) => ({ ...current, [tutorId]: slots }))
  }

  async function handleCancel(id: string) {
    try {
      await updateAppointmentStatus(id, 'cancelled')
      await loadAppointments()
      showToast('Appointment cancelled successfully.', 'ph:x-circle')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  async function handleReschedule(id: string, scheduledAt: string, tutorId: string) {
    try {
      await rescheduleAppointment(id, scheduledAt)
      await loadAppointments()
      await loadRescheduleSlots(tutorId)
      showToast('Reschedule request sent. Your tutor will confirm.', 'ph:calendar-check')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  if (!profile) return null

  return (
    <LearnerAppointmentsView
      appointments={appointments}
      role="parent"
      uiVariant="parent"
      dashboardPath="/parent"
      appointmentsPath="/parent/appointments"
      loading={loading}
      error={error}
      profileUid={profile.uid}
      profileName={profile.displayName}
      rescheduleSlotsByTutor={rescheduleSlotsByTutor}
      onCancel={handleCancel}
      onReschedule={handleReschedule}
      tutorsById={tutorsById}
      onPaymentUpdated={loadAppointments}
      onRefundUpdated={loadAppointments}
    />
  )
}
