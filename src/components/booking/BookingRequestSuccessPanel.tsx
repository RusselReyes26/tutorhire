import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppointmentPaymentModal } from '@/components/booking/AppointmentPaymentModal'
import { BOOKING_HOME_DEPOSIT_PERCENT, BOOKING_PAYMENT_DUE_HOURS } from '@/constants/bookingPayment'
import type { TutorProfile } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'

interface BookingRequestSuccessPanelProps {
  appointmentsPath: string
  appointmentId: string
  tutor: TutorProfile
  payerId: string
  variant?: UiVariant
  onMessageTutor?: () => void
  messaging?: boolean
}

export function BookingRequestSuccessPanel({
  appointmentsPath,
  appointmentId,
  tutor,
  payerId,
  variant = 'default',
  onMessageTutor,
  messaging = false,
}: BookingRequestSuccessPanelProps) {
  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentSubmitted, setPaymentSubmitted] = useState(false)

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p
          className={
            elevated
              ? shell.alertSuccess
              : 'rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800'
          }
        >
          <Icon icon="ph:check-circle-fill" width={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
          Booking request sent! You can message this tutor now.
        </p>

        {paymentSubmitted ? (
          <p
            className={
              elevated
                ? shell.alertSuccess
                : 'rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800'
            }
          >
            <Icon icon="ph:receipt" width={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            Payment proof submitted. Your tutor can review and confirm the session.
          </p>
        ) : (
          <div
            className={
              elevated
                ? shell.alertWarning
                : 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'
            }
          >
            <p style={{ fontWeight: 600, marginBottom: 6 }}>Pay within {BOOKING_PAYMENT_DUE_HOURS} hours to continue</p>
            <p style={{ lineHeight: 1.55, color: elevated ? undefined : 'inherit' }}>
              Submit your GCash or Maya payment here.{' '}
              <strong>Your tutor confirms only after they review your payment screenshot</strong> — not before.
            </p>
            <p style={{ fontSize: 12, marginTop: 8, opacity: 0.9, lineHeight: 1.5 }}>
              Online sessions: pay 100% of the session fee. Home sessions only: pay the{' '}
              {BOOKING_HOME_DEPOSIT_PERCENT}% deposit first; balance in person.
            </p>
          </div>
        )}

        {!paymentSubmitted && (
          <button
            type="button"
            onClick={() => setPaymentOpen(true)}
            className={elevated ? 'btn-primary' : 'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-700'}
            style={elevated ? { justifyContent: 'center' } : undefined}
          >
            <Icon icon="ph:credit-card" width={16} />
            Submit payment
          </button>
        )}

        {onMessageTutor && (
          <button
            type="button"
            onClick={onMessageTutor}
            disabled={messaging}
            className={elevated ? 'btn-ghost' : 'inline-flex w-full items-center justify-center gap-2 rounded-lg border border-brand-600 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-60'}
            style={elevated ? { justifyContent: 'center', width: '100%' } : undefined}
          >
            <Icon icon="ph:chat-circle-dots" width={16} />
            {messaging ? 'Opening chat...' : 'Message tutor'}
          </button>
        )}

        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Unpaid requests are cancelled automatically after {BOOKING_PAYMENT_DUE_HOURS} hours.
        </p>

        <Link to={appointmentsPath} className={elevated ? shell.link : 'text-sm font-medium text-brand-600 hover:underline'}>
          View my appointments →
        </Link>
      </div>

      <AppointmentPaymentModal
        open={paymentOpen}
        appointmentId={appointmentId}
        tutor={tutor}
        payerId={payerId}
        onClose={() => setPaymentOpen(false)}
        onSubmitted={() => setPaymentSubmitted(true)}
      />
    </>
  )
}
