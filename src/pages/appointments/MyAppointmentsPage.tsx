import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorAppointmentsView } from '@/components/appointments/TutorAppointmentsView'
import { TutorBookingTermsModal } from '@/components/booking/TutorBookingTermsModal'
import { DoorBalanceNudgeBanner } from '@/components/booking/DoorBalanceNudgeBanner'
import { UnverifiedTutorBanner } from '@/components/UnverifiedTutorBanner'
import { TutorSuspendedBanner } from '@/components/TutorSuspendedBanner'
import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import { useDoorBalanceNudge } from '@/hooks/useDoorBalanceNudge'
import {
  expireUnpaidAppointmentsForTutor,
  markAppointmentBalanceReceived,
} from '@/services/appointmentPayments'
import {
  cancelAppointmentWithStudentRefund,
  completeDeliveredAppointment,
  getTutorAppointments,
  markAppointmentStudentNoShow,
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
  const { nudgeAppointment } = useDoorBalanceNudge(appointments)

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
        const paid =
          appt &&
          (appt.paymentStatus === 'proof_submitted' ||
            appt.paymentStatus === 'paid' ||
            appt.paymentStatus === 'balance_due')
        showToast(
          paid
            ? `Declined — refund started. Upload GCash/Maya proof within 48 hours.`
            : `Appointment with ${appt?.studentName ?? 'student'} declined`,
          'ph:x-circle-fill',
        )
      } else if (status === 'completed') {
        showToast('Session marked as completed.', 'ph:check-circle-fill')
      }
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  async function handleComplete(id: string) {
    try {
      await completeDeliveredAppointment(id)
      await loadAppointments()
      showToast('Session marked as completed.', 'ph:check-circle-fill')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  async function handleStudentNoShow(id: string) {
    try {
      await markAppointmentStudentNoShow(id)
      await loadAppointments()
      showToast('Marked as student no-show. Deposit kept.', 'ph:user-minus')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  async function handleCancelWithRefund(id: string) {
    try {
      await cancelAppointmentWithStudentRefund(id)
      await loadAppointments()
      const appt = appointments.find((item) => item.id === id)
      const paid =
        appt &&
        (appt.paymentStatus === 'proof_submitted' ||
          appt.paymentStatus === 'paid' ||
          appt.paymentStatus === 'balance_due')
      showToast(
        paid
          ? 'Cancelled — refund started. Upload GCash/Maya proof within 48 hours.'
          : 'Session cancelled.',
        'ph:arrow-counter-clockwise',
      )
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
      <TutorSuspendedBanner tutor={tutorProfile} variant="tutor" />

      {nudgeAppointment && (
        <div style={{ marginBottom: 16 }}>
          <DoorBalanceNudgeBanner
            appointment={nudgeAppointment}
            onMarkReceived={(id) => void handleMarkBalanceReceived(id)}
          />
        </div>
      )}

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
        onComplete={handleComplete}
        onStudentNoShow={handleStudentNoShow}
        onCancelWithRefund={handleCancelWithRefund}
        onMarkBalanceReceived={handleMarkBalanceReceived}
        onRefundUpdated={loadAppointments}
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
