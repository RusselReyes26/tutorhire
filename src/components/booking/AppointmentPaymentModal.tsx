import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { AppointmentPaymentPanel } from '@/components/booking/AppointmentPaymentPanel'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import { getAppointmentById } from '@/services/appointments'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/booking-payment.css'

interface AppointmentPaymentModalProps {
  open: boolean
  appointmentId: string | null
  appointment?: Appointment | null
  tutor: TutorProfile | null
  payerId: string
  onClose: () => void
  onSubmitted: () => void
}

function readActiveShellClass(): string {
  if (document.querySelector('.student-shell')) return 'student-shell'
  if (document.querySelector('.parent-shell')) return 'parent-shell'
  if (document.querySelector('.tutor-shell')) return 'tutor-shell'
  return 'student-shell'
}

export function AppointmentPaymentModal({
  open,
  appointmentId,
  appointment: appointmentProp = null,
  tutor,
  payerId,
  onClose,
  onSubmitted,
}: AppointmentPaymentModalProps) {
  const theme = usePortalShellTheme(open)
  const [shellClass, setShellClass] = useState('student-shell')
  const [appointment, setAppointment] = useState<Appointment | null>(appointmentProp)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) setShellClass(readActiveShellClass())
  }, [open])

  useEffect(() => {
    if (!open) {
      setError('')
      return
    }

    if (appointmentProp) {
      setAppointment(appointmentProp)
      setLoading(false)
      setError('')
      return
    }

    if (!appointmentId) {
      setAppointment(null)
      setError('')
      return
    }

    let cancelled = false
    setLoading(true)
    setError('')

    getAppointmentById(appointmentId)
      .then((appt) => {
        if (cancelled) return
        if (!appt) {
          setError('This booking could not be found.')
          setAppointment(null)
          return
        }
        setAppointment(appt)
      })
      .catch((err) => {
        if (!cancelled) setError(getFirebaseErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, appointmentId, appointmentProp])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className={`booking-payment-modal-backdrop ${shellClass}`}
      data-theme={theme}
      role="presentation"
      onClick={onClose}
    >
      <div
        className="booking-payment-modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-payment-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="booking-payment-modal-header">
          <h2 id="booking-payment-modal-title" className="booking-payment-modal-title">
            Complete payment
          </h2>
          <button type="button" className="booking-payment-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="ph:x" width={18} />
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading booking…" size="sm" />
        ) : error ? (
          <p style={{ fontSize: 13, color: 'var(--danger-text)' }}>{error}</p>
        ) : appointment ? (
          <AppointmentPaymentPanel
            appointment={appointment}
            tutor={tutor}
            payerId={payerId}
            variant="elevated"
            embeddedInModal
            onUpdated={() => {
              onSubmitted()
              onClose()
            }}
          />
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
