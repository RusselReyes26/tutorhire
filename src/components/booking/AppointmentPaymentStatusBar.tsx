import { Icon } from '@iconify/react'
import { ProofPreviewButton } from '@/components/media/ProofPreviewButton'
import type { Appointment } from '@/types/appointment'
import { paymentStatusLabel } from '@/utils/bookingPayment'
import '@/styles/booking-payment.css'

type PaymentBarTone = 'success' | 'info' | 'warning' | 'neutral' | 'danger'

function toneForAppointment(appointment: Appointment): PaymentBarTone {
  if (appointment.paymentStatus === 'refunded') return 'success'
  if (appointment.paymentStatus === 'paid') return 'success'
  if (appointment.paymentStatus === 'proof_submitted') return 'info'
  if (appointment.paymentStatus === 'balance_due') return 'info'
  if (appointment.paymentStatus === 'unpaid' && appointment.status === 'pending') return 'warning'
  return 'neutral'
}

function iconForAppointment(appointment: Appointment): string {
  if (appointment.paymentStatus === 'refunded') return 'ph:arrow-counter-clockwise'
  if (appointment.paymentStatus === 'paid') return 'ph:check-circle-fill'
  if (appointment.paymentStatus === 'proof_submitted') return 'ph:receipt-fill'
  if (appointment.paymentStatus === 'balance_due') return 'ph:hand-coins'
  if (appointment.paymentStatus === 'unpaid') return 'ph:hourglass-medium'
  return 'ph:credit-card'
}

interface AppointmentPaymentStatusBarProps {
  appointment: Appointment
  /** Extra note after the status (e.g. decline after payment). */
  note?: string
  /** Override default status title. */
  title?: string
  showProofLink?: boolean
  className?: string
}

/** Shared payment status strip for student, parent, and tutor appointment cards. */
export function AppointmentPaymentStatusBar({
  appointment,
  note,
  title,
  showProofLink = true,
  className = '',
}: AppointmentPaymentStatusBarProps) {
  const tone = toneForAppointment(appointment)
  const label = title ?? paymentStatusLabel(appointment.paymentStatus)
  const reference = appointment.paymentReference?.trim() || null
  const proofUrl = showProofLink ? appointment.paymentProofUrl : null

  return (
    <div className={`appt-pay-status appt-pay-status--${tone}${className ? ` ${className}` : ''}`}>
      <div className="appt-pay-status-main">
        <span className="appt-pay-status-icon" aria-hidden>
          <Icon icon={iconForAppointment(appointment)} width={16} />
        </span>
        <div className="appt-pay-status-copy">
          <div className="appt-pay-status-title">{label}</div>
          {(reference || note) && (
            <div className="appt-pay-status-meta">
              {reference ? <span className="appt-pay-status-ref">Ref {reference}</span> : null}
              {reference && note ? <span aria-hidden>·</span> : null}
              {note ? <span>{note}</span> : null}
            </div>
          )}
        </div>
      </div>
      {proofUrl ? (
        <ProofPreviewButton
          url={proofUrl}
          className="appt-pay-status-proof"
          label="View proof"
          alt="Payment proof"
          icon="ph:image"
        />
      ) : null}
    </div>
  )
}
