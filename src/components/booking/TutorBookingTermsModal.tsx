import { Icon } from '@iconify/react'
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
        aria-labelledby="tutor-booking-terms-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="tutor-booking-terms-header">
          <div className="tutor-booking-terms-header-main">
            <span className="tutor-booking-terms-icon" aria-hidden>
              <Icon icon="ph:handshake" width={22} />
            </span>
            <div>
              <h2 id="tutor-booking-terms-title" className="tutor-booking-terms-title">
                Booking payment terms
              </h2>
              <p className="tutor-booking-terms-lead">
                Review these rules before confirming paid bookings. You must be 18 or older to tutor
                on TutorHire.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="tutor-booking-terms-close"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={18} />
          </button>
        </header>

        <div className="tutor-booking-terms-body">
          <section className="tutor-booking-terms-section">
            <h3 className="tutor-booking-terms-section-title">
              <Icon icon="ph:wallet" width={16} />
              Payments
            </h3>
            <ul className="tutor-booking-terms-list">
              <li>Only confirm after you have verified the student&apos;s GCash/Maya screenshot.</li>
              <li>
                Online bookings: student pays 100% of the session fee. Home bookings: student pays a{' '}
                {BOOKING_HOME_DEPOSIT_PERCENT}% deposit; collect the balance in person.
              </li>
              <li>Home session addresses are shared only after deposit payment or confirmation.</li>
            </ul>
          </section>

          <section className="tutor-booking-terms-section">
            <h3 className="tutor-booking-terms-section-title">
              <Icon icon="ph:calendar-x" width={16} />
              Cancellations &amp; no-shows
            </h3>
            <ul className="tutor-booking-terms-list">
              <li>{BOOKING_CANCELLATION_POLICY.studentNoShow}</li>
              <li>
                Students must follow the{' '}
                <Link
                  to="/booking-payment-terms#student-no-show-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Student No-Show and Cancellation Policy
                </Link>
                .
              </li>
              <li>{BOOKING_CANCELLATION_POLICY.tutorNoShow}</li>
            </ul>
          </section>

          <section className="tutor-booking-terms-section">
            <h3 className="tutor-booking-terms-section-title">
              <Icon icon="ph:arrow-counter-clockwise" width={16} />
              Refunds
            </h3>
            <ul className="tutor-booking-terms-list">
              {TUTOR_REFUND_POLICY_SUMMARY.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <p className="tutor-booking-terms-footer-note">
            Full details:{' '}
            <Link to="/booking-payment-terms#tutor-refund-policy" target="_blank" rel="noopener noreferrer">
              Tutor Refund Policy
            </Link>
            {' · '}
            <Link to="/booking-payment-terms" target="_blank" rel="noopener noreferrer">
              Booking Payment Terms
            </Link>
          </p>
        </div>

        <div className="tutor-booking-terms-actions">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={accepting}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={accepting} onClick={onAccept}>
            {accepting ? 'Saving…' : 'I understand — continue'}
          </button>
        </div>
      </div>
    </div>
  )
}
