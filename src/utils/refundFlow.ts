import {
  REFUND_CONFIRM_DEADLINE_HOURS,
  REFUND_PROOF_DEADLINE_HOURS,
} from '@/constants/bookingPayment'
import { SESSION_CANCEL_REASON } from '@/constants/sessionOutcome'
import type { Appointment, AppointmentRefundStatus } from '@/types/appointment'
import { isSessionEnded } from '@/utils/appointmentDisplay'

const PAID_STATUSES = new Set(['proof_submitted', 'paid', 'balance_due'])

export function refundDeadlineFromNow(hours = REFUND_PROOF_DEADLINE_HOURS): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
}

export function refundConfirmDeadlineFromNow(
  hours = REFUND_CONFIRM_DEADLINE_HOURS,
): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
}

/** Resolve confirm-by deadline for proof_submitted bookings (including legacy docs). */
export function resolveRefundConfirmDeadline(appointment: {
  refundConfirmDeadlineAt?: string | null
  refundProofSubmittedAt?: string | null
}): string | null {
  if (appointment.refundConfirmDeadlineAt) return appointment.refundConfirmDeadlineAt
  if (!appointment.refundProofSubmittedAt) return null
  return new Date(
    new Date(appointment.refundProofSubmittedAt).getTime() +
      REFUND_CONFIRM_DEADLINE_HOURS * 60 * 60 * 1000,
  ).toISOString()
}

export function refundAmountLabel(appointment: Appointment): string {
  const amount = appointment.amountRequiredNow
  return `₱${amount}`
}

export function isRefundDepositPaid(appointment: Appointment): boolean {
  return PAID_STATUSES.has(appointment.paymentStatus)
}

export function isStudentNoShowCancellation(appointment: Appointment): boolean {
  return (
    appointment.status === 'cancelled' &&
    appointment.cancellationReason === SESSION_CANCEL_REASON.studentNoShow
  )
}

export function isTutorCancelledWithRefund(appointment: Appointment): boolean {
  return (
    appointment.status === 'cancelled' &&
    appointment.cancellationReason === SESSION_CANCEL_REASON.tutorCancelled
  )
}

/**
 * Confirmed session ended without completion — learner can claim tutor no-show
 * and request a deposit refund.
 */
export function isTutorNoShowRefundClaim(appointment: Appointment): boolean {
  return (
    appointment.status === 'confirmed' &&
    appointment.demoJoinAnytime !== true &&
    isSessionEnded(appointment.scheduledAt, appointment.durationMinutes) &&
    canRequestDepositRefund(appointment)
  )
}

export function canRequestDepositRefund(appointment: Appointment): boolean {
  if (!isRefundDepositPaid(appointment)) return false
  if (appointment.refundStatus) return false
  if (appointment.refundDismissedAt) return false
  if (appointment.status === 'pending') return false
  // Session was delivered — no deposit refund; use Report for disputes.
  if (appointment.status === 'completed') return false
  // Tutor kept deposit after student no-show — not refundable.
  if (isStudentNoShowCancellation(appointment)) return false
  // Tutor declined after payment — student is owed a refund.
  if (appointment.status === 'declined') return true
  if (isTutorCancelledWithRefund(appointment)) return true
  if (appointment.demoJoinAnytime) return false
  return isSessionEnded(appointment.scheduledAt, appointment.durationMinutes) ||
    appointment.status === 'cancelled'
}

/** Paid decline or tutor-fault cancel that should enter the refund proof flow. */
export function shouldAutoStartTutorFaultRefund(appointment: Appointment): boolean {
  if (!isRefundDepositPaid(appointment)) return false
  if (appointment.refundStatus) return false
  if (appointment.refundDismissedAt) return false
  if (appointment.status === 'declined') return true
  return isTutorCancelledWithRefund(appointment)
}

/** @deprecated Prefer shouldAutoStartTutorFaultRefund */
export function shouldAutoStartDeclineRefund(appointment: Appointment): boolean {
  return shouldAutoStartTutorFaultRefund(appointment)
}

export function canSubmitRefundProof(appointment: Appointment): boolean {
  return (
    appointment.refundStatus === 'requested' || appointment.refundStatus === 'overdue'
  )
}

export function canConfirmRefund(appointment: Appointment): boolean {
  return appointment.refundStatus === 'proof_submitted'
}

export function canDisputeRefund(appointment: Appointment): boolean {
  return appointment.refundStatus === 'proof_submitted'
}

export function shouldShowRefundPanel(appointment: Appointment): boolean {
  if (appointment.paymentStatus === 'refunded') return true
  if (appointment.refundDismissedAt) return true
  if (appointment.refundStatus) return true
  return canRequestDepositRefund(appointment)
}

export function refundStatusLabel(status: AppointmentRefundStatus): string {
  const labels: Record<AppointmentRefundStatus, string> = {
    requested: 'Refund requested — waiting for tutor proof',
    proof_submitted: 'Refund proof submitted — confirm receipt',
    disputed: 'Refund disputed — admin reviewing',
    overdue: 'Refund overdue — tutor missed deadline',
  }
  return labels[status]
}

export type RefundOriginKind =
  | 'tutor_declined'
  | 'tutor_cancelled'
  | 'student_requested'
  | 'tutor_no_show_eligible'
  | 'unknown'

export interface RefundOriginExplanation {
  kind: RefundOriginKind
  /** Short label for status rows */
  title: string
  /** Full sentence: who started it and why */
  reason: string
}

/**
 * Explains who started the deposit refund and why (student request vs auto-start).
 */
export function getRefundOriginExplanation(
  appointment: Appointment,
  viewer: 'tutor' | 'learner' = 'learner',
): RefundOriginExplanation | null {
  const forTutor = viewer === 'tutor'

  if (appointment.status === 'declined' && isRefundDepositPaid(appointment)) {
    return {
      kind: 'tutor_declined',
      title: 'Started automatically — tutor declined',
      reason: forTutor
        ? 'You declined this booking after payment was received. TutorHire started a deposit refund automatically so you can send the money back and upload proof.'
        : 'The tutor declined after you paid. A deposit refund was started automatically — the tutor must send the money back and upload proof.',
    }
  }

  if (isTutorCancelledWithRefund(appointment)) {
    return {
      kind: 'tutor_cancelled',
      title: 'Started automatically — tutor cancelled',
      reason: forTutor
        ? 'You cancelled after the session window. TutorHire started a deposit refund automatically so you can send the money back and upload proof.'
        : 'The tutor cancelled after the session window. A deposit refund was started automatically — the tutor must send the money back and upload proof.',
    }
  }

  if (appointment.refundStatus) {
    return {
      kind: 'student_requested',
      title: 'Requested by student / parent',
      reason: forTutor
        ? 'The student or linked parent requested a deposit refund (for example after a tutor no-show claim). Send the deposit back via GCash/Maya and upload proof here.'
        : 'You (or the linked parent) requested this deposit refund. The tutor must send the money back and upload proof within the deadline.',
    }
  }

  if (isTutorNoShowRefundClaim(appointment)) {
    return {
      kind: 'tutor_no_show_eligible',
      title: 'You can request a refund',
      reason: forTutor
        ? 'Session time has ended without completion. The learner may request a deposit refund if they believe you did not deliver the session.'
        : 'Session time has ended and the tutor has not marked it complete. If the tutor did not show up, you can request a deposit refund below.',
    }
  }

  if (canRequestDepositRefund(appointment)) {
    return {
      kind: 'unknown',
      title: 'Deposit may be refundable',
      reason: forTutor
        ? 'This booking may require a deposit refund under platform policy.'
        : 'You can request a deposit refund for this booking if it qualifies under platform policy.',
    }
  }

  return null
}

export function formatRefundDeadline(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return 'Deadline passed'
  const hours = Math.floor(ms / (60 * 60 * 1000))
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000))
  if (hours >= 1) return `Tutor has ${hours}h ${minutes}m to submit proof`
  return `Tutor has ${minutes}m to submit proof`
}

export function formatRefundConfirmDeadline(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) {
    return `No response within ${REFUND_CONFIRM_DEADLINE_HOURS} hours — refund will be marked received automatically`
  }
  const hours = Math.floor(ms / (60 * 60 * 1000))
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000))
  if (hours >= 1) {
    return `Confirm or dispute within ${hours}h ${minutes}m — otherwise this refund is marked received`
  }
  return `Confirm or dispute within ${minutes}m — otherwise this refund is marked received`
}

export const REFUND_AUTO_CONFIRMED_BY = 'system:auto_confirm'

export function isRefundAutoConfirmed(appointment: Appointment): boolean {
  return appointment.refundConfirmedBy === REFUND_AUTO_CONFIRMED_BY
}

export function isRefundPayer(appointment: Appointment, uid: string): boolean {
  return appointment.studentId === uid || appointment.parentId === uid
}
