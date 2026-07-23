/** Cancellation reasons tied to post-session outcome actions. */
export const SESSION_CANCEL_REASON = {
  paymentTimeout: 'payment_timeout',
  studentNoShow: 'student_no_show',
  tutorCancelled: 'tutor_cancelled',
} as const

export type SessionCancelReason =
  (typeof SESSION_CANCEL_REASON)[keyof typeof SESSION_CANCEL_REASON]

export function sessionCancelReasonLabel(reason: string | null | undefined): string | null {
  if (!reason) return null
  if (reason === SESSION_CANCEL_REASON.paymentTimeout) return 'Payment timeout'
  if (reason === SESSION_CANCEL_REASON.studentNoShow) return 'Student no-show'
  if (reason === SESSION_CANCEL_REASON.tutorCancelled) return 'Tutor cancelled — refund owed'
  return reason
}
