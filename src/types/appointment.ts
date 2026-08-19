import type { MeetingPlace } from '@/constants/rosarioLocation'
import type { TutoringMode } from './tutor'

export type AppointmentStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'completed'

export type AppointmentPaymentStatus =
  | 'unpaid'
  | 'proof_submitted'
  | 'paid'
  | 'balance_due'
  | 'refunded'

export type AppointmentPaymentMethod = 'gcash' | 'maya'

export type AppointmentRefundStatus =
  | 'requested'
  | 'proof_submitted'
  | 'disputed'
  | 'overdue'

export interface Appointment {
  id: string
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  parentId: string | null
  subject: string
  mode: TutoringMode
  scheduledAt: string
  durationMinutes: number
  status: AppointmentStatus
  notes: string
  createdAt: string
  updatedAt: string
  hourlyRate: number
  sessionFee: number
  amountRequiredNow: number
  balanceDue: number
  paymentStatus: AppointmentPaymentStatus
  paymentMethod: AppointmentPaymentMethod | null
  paymentProofUrl: string | null
  paymentReference: string | null
  paymentDueAt: string
  paymentSubmittedAt: string | null
  termsAcceptedAt: string | null
  termsAcceptedBy: string | null
  termsVersion: string | null
  meetingPlace: MeetingPlace | null
  sessionBarangay: string | null
  sessionAddressLine: string | null
  sessionAddress: string | null
  /** @deprecated Use sessionAddress — kept for older bookings */
  sessionHomeAddress: string | null
  balancePaidAt: string | null
  cancellationReason: string | null
  refundStatus: AppointmentRefundStatus | null
  refundRequestedAt: string | null
  refundRequestedBy: string | null
  refundDeadlineAt: string | null
  /** Deadline for student/parent to confirm or dispute after proof is uploaded. */
  refundConfirmDeadlineAt: string | null
  refundProofUrl: string | null
  refundProofReference: string | null
  refundProofMethod: AppointmentPaymentMethod | null
  refundProofSubmittedAt: string | null
  refundConfirmedAt: string | null
  refundConfirmedBy: string | null
  refundDisputedAt: string | null
  refundDisputeNote: string | null
  refundMarkedAt: string | null
  refundMarkedBy: string | null
  /** Admin closed escalation without marking payment refunded (tutor side upheld). */
  refundDismissedAt: string | null
  refundDismissedBy: string | null
  /** Live video room closed for all participants (Leave keeps this null). */
  videoSessionClosedAt: string | null
  videoSessionClosedBy: string | null
  /**
   * Admin-seeded defense session — Join stays available regardless of the
   * scheduled clock. Clients cannot set this; Firestore rules keep it immutable.
   */
  demoJoinAnytime?: boolean
}

export interface BookableSlot {
  value: string
  label: string
}
