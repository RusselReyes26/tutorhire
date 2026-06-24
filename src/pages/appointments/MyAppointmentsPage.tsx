import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorAppointmentsView } from '@/components/appointments/TutorAppointmentsView'
import { TutorBookingTermsModal } from '@/components/booking/TutorBookingTermsModal'
import { UnverifiedTutorBanner } from '@/components/UnverifiedTutorBanner'
import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import {
  expireUnpaidAppointmentsForTutor,
  markAppointmentBalanceReceived,
} from '@/services/appointmentPayments'
import {
  getTutorAppointments,
  updateAppointmentStatus,
} from '@/services/appointments'
import { getRatingsForAppointments } from '@/services/ratings'
import { acceptTutorBookingTerms, getTutorProfile } from '@/services/tutors'
import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import { filterAppointmentsBySearch } from '@/utils/appointmentDisplay'
import { canTutorConfirmPayment } from '@/utils/bookingPayment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { isTutorVerified } from '@/utils/verification'
import type { TutorProfile } from '@/types/tutor'
import '@/styles/appointments.css'

export function MyAppointmentsPage() {
  const { profile } = useAuth()
  const showToast = useDashboardShellToast()
  const [searchParams] = useSearchParams()
  const searchQuery = searchParams.get('search')?.trim() ?? ''

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [ratingsByAppointment, setRatingsByAppointment] = useState<Record<string, TutorRating>>(
    {},
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null)
  const [termsModalOpen, setTermsModalOpen] = useState(false)
  const [pendingConfirmId, setPendingConfirmId] = useState<string | null>(null)
  const [acceptingTerms, setAcceptingTerms] = useState(false)

  const tutorVerified = tutorProfile ? isTutorVerified(tutorProfile) : true

  const loadAppointments = useCallback(async () => {
    if (!profile) return

    setLoading(true)
    setError('')

    try {
      await expireUnpaidAppointmentsForTutor(profile.uid)
      const loaded = await getTutorAppointments(profile.uid)
      setAppointments(loaded)

      const completedIds = loaded
        .filter((appointment) => appointment.status === 'completed')
        .map((appointment) => appointment.id)
      setRatingsByAppointment(await getRatingsForAppointments(completedIds))
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    if (!profile) return
    getTutorProfile(profile.uid).then(setTutorProfile)
  }, [profile])

  useEffect(() => {
    loadAppointments()
  }, [loadAppointments])

  const filteredAppointments = useMemo(
    () => filterAppointmentsBySearch(appointments, searchQuery),
    [appointments, searchQuery],
  )

  async function confirmAppointment(id: string) {
    await updateAppointmentStatus(id, 'confirmed')
    await loadAppointments()
    const appt = appointments.find((item) => item.id === id)
    showToast(
      `Appointment with ${appt?.studentName ?? 'student'} confirmed`,
      'ph:check-circle-fill',
    )
  }

  function handleConfirmRequest(id: string) {
    const appointment = appointments.find((item) => item.id === id)
    if (!appointment) return

    if (!canTutorConfirmPayment(appointment)) {
      setError('You can only confirm after the student uploads payment proof.')
      return
    }

    if (!tutorProfile?.bookingTermsAcceptedAt) {
      setPendingConfirmId(id)
      setTermsModalOpen(true)
      return
    }

    void confirmAppointment(id).catch((err) => {
      setError(getFirebaseErrorMessage(err))
    })
  }

  async function handleAcceptTerms() {
    if (!profile || !pendingConfirmId) return

    setAcceptingTerms(true)
    try {
      await acceptTutorBookingTerms(profile.uid)
      setTutorProfile((current) =>
        current ? { ...current, bookingTermsAcceptedAt: new Date().toISOString() } : current,
      )
      setTermsModalOpen(false)
      await confirmAppointment(pendingConfirmId)
      setPendingConfirmId(null)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setAcceptingTerms(false)
    }
  }

  async function handleAction(id: string, status: Appointment['status']) {
    try {
      await updateAppointmentStatus(id, status)
      await loadAppointments()
      if (status === 'declined') {
        const appt = appointments.find((item) => item.id === id)
        showToast(`Appointment with ${appt?.studentName ?? 'student'} declined`, 'ph:x-circle-fill')
      } else if (status === 'completed') {
        showToast('Session marked as completed.', 'ph:check-circle-fill')
      }
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  async function handleMarkBalanceReceived(id: string) {
    if (!profile) return
    try {
      await markAppointmentBalanceReceived(id, profile.uid)
      await loadAppointments()
      showToast('Balance marked as received.', 'ph:hand-coins')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  if (!profile) return null

  return (
    <>
      <UnverifiedTutorBanner tutor={tutorProfile} variant="tutor" />

      <TutorAppointmentsView
        appointments={filteredAppointments}
        loading={loading}
        error={error}
        searchQuery={searchQuery}
        appointmentsPath="/tutor/appointments"
        actionsEnabled={tutorVerified}
        ratingsByAppointment={ratingsByAppointment}
        onConfirm={handleConfirmRequest}
        onDecline={(id) => handleAction(id, 'declined')}
        onComplete={(id) => handleAction(id, 'completed')}
        onMarkBalanceReceived={handleMarkBalanceReceived}
      />

      <TutorBookingTermsModal
        open={termsModalOpen}
        accepting={acceptingTerms}
        onAccept={() => void handleAcceptTerms()}
        onClose={() => {
          setTermsModalOpen(false)
          setPendingConfirmId(null)
        }}
      />
    </>
  )
}
