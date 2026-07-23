import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingDeposit'

export const STUDENT_NO_SHOW_POLICY_TITLE = 'Student No-Show and Cancellation Policy'

export const STUDENT_NO_SHOW_LATE_MINUTES = 15
export const STUDENT_CANCELLATION_NOTICE_HOURS = 24

export const STUDENT_NO_SHOW_POLICY_PARAGRAPHS = [
  `If a student books a tutoring session and pays the required amount — for home sessions, the home deposit (${BOOKING_HOME_DEPOSIT_PERCENT}% of the session fee); for online sessions, the full advance payment — but fails to attend the scheduled session without prior notice, the student shall be considered a "No-Show."`,
  `A student who is more than ${STUDENT_NO_SHOW_LATE_MINUTES} minutes late to the scheduled session without notifying the tutor may also be considered a No-Show at the tutor's discretion.`,
  'In the event of a No-Show, the tutor shall be entitled to retain the deposit or advance payment actually paid for that booking as compensation for the reserved time, preparation, and opportunity cost incurred due to the student\'s absence. The student shall not be entitled to a refund of that deposit or advance payment.',
  `If the student wishes to cancel or reschedule a session, notice must be provided at least ${STUDENT_CANCELLATION_NOTICE_HOURS} hours before the scheduled session unless otherwise agreed upon by both parties. Refund eligibility for cancellations made within the required notice period shall be determined in accordance with the tutor's stated cancellation policy.`,
  'Exceptions may be considered in cases involving emergencies, serious illness, accidents, natural disasters, or other circumstances beyond the student\'s reasonable control. Supporting documentation may be requested by the tutor or TutorHire where necessary.',
  'TutorHire reserves the right to investigate disputes regarding student absences, cancellations, or refund requests and may request supporting evidence from either party. Repeated No-Shows or abuse of the booking system may result in account warnings, temporary suspension, or permanent removal from the TutorHire platform.',
] as const

export const STUDENT_NO_SHOW_POLICY_SUMMARY = [
  'Missing a session without notice is a No-Show — the tutor may keep your home deposit or online advance payment.',
  `Cancel or reschedule at least ${STUDENT_CANCELLATION_NOTICE_HOURS} hours ahead unless you and your tutor agree otherwise.`,
  'Repeated no-shows may lead to warnings, suspension, or removal from TutorHire.',
] as const
