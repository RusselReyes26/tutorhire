import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingDeposit'
import {
  STUDENT_CANCELLATION_NOTICE_HOURS,
  STUDENT_NO_SHOW_LATE_MINUTES,
} from '@/constants/studentNoShowPolicy'

export const BOOKING_PAYMENT_TERMS_PATH = '/booking-payment-terms'

export { BOOKING_HOME_DEPOSIT_PERCENT }
export const BOOKING_PAYMENT_DUE_HOURS = 24
export const REFUND_PROOF_DEADLINE_HOURS = 48
/** After tutor uploads refund proof, student/parent must confirm or dispute within this window. */
export const REFUND_CONFIRM_DEADLINE_HOURS = 24

export const BOOKING_PAYMENT_METHODS = ['GCash', 'Maya'] as const

export const BOOKING_PAYMENT_TERMS_SUMMARY = [
  'Online sessions require full payment (100% of the session fee) via GCash or Maya before the tutor can confirm.',
  `Home-based sessions only: a ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee is required within ${BOOKING_PAYMENT_DUE_HOURS} hours; the remaining balance is paid in person when the tutor arrives. The session fee is the tutor’s hourly rate × session duration.`,
  `If payment is not submitted within ${BOOKING_PAYMENT_DUE_HOURS} hours of the booking request, the appointment is automatically cancelled.`,
  'If the tutor does not show up, request a deposit refund in Appointments. The tutor must send proof within 48 hours; you then have 24 hours to confirm receipt or dispute. TutorHire admin steps in if refund is overdue or disputed. Refunds are based on the deposit you paid for that booking.',
  'If the student does not show up, the deposit (home) or advance payment (online) is kept by the tutor.',
  'For home sessions, the student address is only shared with the tutor after deposit payment or booking confirmation.',
] as const

export const BOOKING_CANCELLATION_POLICY = {
  paymentTimeoutHours: BOOKING_PAYMENT_DUE_HOURS,
  paymentTimeoutLabel: `No payment within ${BOOKING_PAYMENT_DUE_HOURS} hours → booking auto-cancelled`,
  tutorNoShow:
    'Tutor no-show — tutor submits GCash/Maya refund proof for the amount paid; student confirms receipt in the app',
  studentNoShow:
    `Student no-show — tutor keeps deposit/advance; ${STUDENT_NO_SHOW_LATE_MINUTES}+ min late without notice may count as no-show`,
  studentCancellationNotice: `${STUDENT_CANCELLATION_NOTICE_HOURS}-hour notice required to cancel or reschedule unless agreed otherwise`,
  homeAddress:
    'Home address is shown to tutors only after deposit proof is submitted or the booking is confirmed (enforced in Firestore, not only in the app UI)',
} as const
