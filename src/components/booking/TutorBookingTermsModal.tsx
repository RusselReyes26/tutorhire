import { Link } from 'react-router-dom'
import {
  BOOKING_CANCELLATION_POLICY,
  BOOKING_HOME_DEPOSIT_PERCENT,
} from '@/constants/bookingPayment'
import { TUTOR_REFUND_POLICY_SUMMARY } from '@/constants/tutorRefundPolicy'

interface TutorBookingTermsModalProps {
  open: boolean
  accepting: boolean
  onAccept: () => void
  onClose: () => void
}

export function TutorBookingTermsModal({
  open,
  accepting,
  onAccept,
  onClose,
}: TutorBookingTermsModalProps) {
  if (!open) return null

  return (
    <div className="tutor-booking-terms-backdrop" role="presentation" onClick={onClose}>
      <div
        className="tutor-booking-terms-box"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="tutor-booking-terms-title">Tutor booking payment terms</h2>
        <p className="tutor-booking-terms-lead">
          Before confirming paid bookings, you agree to TutorHire&apos;s session payment policies.
          You must be 18 years or older to register as a tutor.
        </p>
        <ul className="tutor-booking-terms-list">
          <li>Only confirm after you have verified the student&apos;s GCash/Maya screenshot.</li>
          <li>
            Online bookings: student pays 100% of the session fee. Home bookings only: student pays a{' '}
            {BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee; balance is collected in person.
          </li>
          <li>{BOOKING_CANCELLATION_POLICY.studentNoShow}</li>
          <li>
            Students must follow the{' '}
            <Link to="/booking-payment-terms#student-no-show-policy" target="_blank" rel="noopener noreferrer">
              Student No-Show and Cancellation Policy
            </Link>
            .
          </li>
          <li>{BOOKING_CANCELLATION_POLICY.tutorNoShow}</li>
          <li>Home session addresses are shared only after deposit payment or confirmation.</li>
          {TUTOR_REFUND_POLICY_SUMMARY.map((item) => (
            <li key={item}>{item}</li>
          ))}
          <li>
            Read the full policy in the{' '}
            <Link to="/booking-payment-terms#tutor-refund-policy" target="_blank" rel="noopener noreferrer">
              Tutor Refund Policy
            </Link>{' '}
            and{' '}
            <Link to="/booking-payment-terms" target="_blank" rel="noopener noreferrer">
              Booking Payment Terms
            </Link>
            .
          </li>
        </ul>
        <div className="tutor-booking-terms-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={accepting} onClick={onAccept}>
            {accepting ? 'Saving...' : 'I understand — continue'}
          </button>
        </div>
      </div>
    </div>
  )
}
