import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { REFUND_CONFIRM_DEADLINE_HOURS } from '@/constants/bookingPayment'
import type { Appointment } from '@/types/appointment'
import type { UserRole } from '@/types'
import {
  confirmAppointmentRefund,
  disputeAppointmentRefund,
  ensurePaidDeclineRefund,
  requestAppointmentRefund,
} from '@/services/appointmentPayments'
import { AppointmentRefundProofModal } from '@/components/booking/AppointmentRefundProofModal'
import { RefundPolicySummary } from '@/components/booking/RefundPolicySummary'
import { ProofPreviewButton } from '@/components/media/ProofPreviewButton'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  canConfirmRefund,
  canRequestDepositRefund,
  canSubmitRefundProof,
  formatRefundConfirmDeadline,
  formatRefundDeadline,
  getRefundOriginExplanation,
  isRefundAutoConfirmed,
  isRefundPayer,
  isTutorNoShowRefundClaim,
  refundAmountLabel,
  refundStatusLabel,
  resolveRefundConfirmDeadline,
  shouldAutoStartDeclineRefund,
  shouldShowRefundPanel,
} from '@/utils/refundFlow'

interface AppointmentRefundPanelProps {
  appointment: Appointment
  role: UserRole
  actorId: string
  onUpdated: () => void
  variant?: 'elevated' | 'tutor'
  /** Hide the “How refunds work” block (shown in DepositRefundInfoButton modal instead). */
  hidePolicySummary?: boolean
}

export function AppointmentRefundPanel({
  appointment,
  role,
  actorId,
  onUpdated,
  variant = 'elevated',
  hidePolicySummary = false,
}: AppointmentRefundPanelProps) {
  const [disputeNote, setDisputeNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [proofModalOpen, setProofModalOpen] = useState(false)
  const healAttempted = useRef(false)

  useEffect(() => {
    healAttempted.current = false
  }, [appointment.id])

  useEffect(() => {
    if (!shouldAutoStartDeclineRefund(appointment) || healAttempted.current) return
    healAttempted.current = true
    void ensurePaidDeclineRefund(appointment.id)
      .then((started) => {
        if (started) onUpdated()
      })
      .catch(() => {
        healAttempted.current = false
      })
  }, [appointment, onUpdated])

  if (!shouldShowRefundPanel(appointment)) return null

  const elevated = variant === 'elevated'
  const panelClass = elevated ? 'appt-refund-panel' : 'appt-refund-panel tutor-appt-refund-panel'
  const isPayer = isRefundPayer(appointment, actorId)
  const isTutor = role === 'tutor' && appointment.tutorId === actorId
  const tutorNoShowClaim = isTutorNoShowRefundClaim(appointment)
  const origin = getRefundOriginExplanation(appointment, isTutor ? 'tutor' : 'learner')

  async function runAction(action: () => Promise<void>, success: string) {
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(success)
      setDisputeNote('')
      onUpdated()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRequestRefund() {
    await runAction(
      () => requestAppointmentRefund(appointment.id, actorId),
      'Refund requested. The tutor has 48 hours to submit GCash/Maya proof.',
    )
  }

  async function handleConfirm() {
    await runAction(
      () => confirmAppointmentRefund(appointment.id, actorId),
      'Refund confirmed. This booking is marked as refunded.',
    )
  }

  async function handleDispute() {
    await runAction(
      () => disputeAppointmentRefund(appointment.id, actorId, disputeNote),
      'Refund disputed. TutorHire admin will review this case.',
    )
  }

  if (appointment.paymentStatus === 'refunded') {
    const viaAuto = isRefundAutoConfirmed(appointment)
    const viaStudent = Boolean(appointment.refundConfirmedBy) && !viaAuto
    const viaAdmin = Boolean(appointment.refundMarkedBy)
    return (
      <div className={`${panelClass} is-complete`}>
        <Icon icon="ph:check-circle-fill" width={16} style={{ color: '#10b981' }} />
        <span>
          {viaAuto
            ? `Refund marked received automatically after ${REFUND_CONFIRM_DEADLINE_HOURS} hours with no response (${refundAmountLabel(appointment)}).`
            : viaStudent
              ? `Refund confirmed by ${appointment.studentName} (${refundAmountLabel(appointment)}).`
              : viaAdmin
                ? `Refund marked complete by TutorHire admin (${refundAmountLabel(appointment)}).`
                : `Refund completed (${refundAmountLabel(appointment)}).`}
        </span>
      </div>
    )
  }

  if (appointment.refundDismissedAt && !appointment.refundStatus) {
    return (
      <div className={`${panelClass} is-complete`}>
        <Icon icon="ph:info-fill" width={16} style={{ color: '#64748b' }} />
        <span>
          TutorHire admin closed this refund case. No further deposit refund is required on this
          booking.
        </span>
      </div>
    )
  }

  return (
    <div className={`${panelClass}${hidePolicySummary ? ' appt-refund-panel--actions' : ''}`}>
      {!hidePolicySummary && (
        <>
          <div className="appt-refund-panel-head">
            <Icon icon="ph:arrow-counter-clockwise" width={16} style={{ color: '#f59e0b' }} />
            <div>
              <div className="appt-refund-panel-title">Deposit refund</div>
              {appointment.refundStatus && (
                <div className="appt-refund-panel-status">
                  {refundStatusLabel(appointment.refundStatus)}
                </div>
              )}
            </div>
          </div>

          <RefundPolicySummary role={role} />
        </>
      )}

      {hidePolicySummary && appointment.refundStatus && (
        <div className="appt-refund-panel-head appt-refund-panel-head--compact">
          <Icon icon="ph:arrow-counter-clockwise" width={14} style={{ color: '#f59e0b' }} />
          <div className="appt-refund-panel-status">
            Refund status: {refundStatusLabel(appointment.refundStatus)}
          </div>
        </div>
      )}

      {origin && (isPayer || isTutor) && appointment.refundStatus !== 'disputed' && (
        <div className="appt-refund-origin">
          <div className="appt-refund-origin-title">
            <Icon icon="ph:info-fill" width={14} />
            Why this refund
          </div>
          <p className="appt-refund-origin-label">{origin.title}</p>
          <p className="appt-refund-origin-reason">{origin.reason}</p>
          <p className="appt-refund-panel-route-hint">
            {isPayer
              ? 'Use Report on this appointment only for separate misconduct — not as a substitute for the refund steps here.'
              : 'If the student disputes your proof, admin will review. Use Report only for separate misconduct concerns.'}
          </p>
        </div>
      )}

      {appointment.refundStatus === 'requested' && appointment.refundDeadlineAt && (
        <p className="appt-refund-panel-hint">{formatRefundDeadline(appointment.refundDeadlineAt)}</p>
      )}

      {appointment.refundStatus === 'proof_submitted' &&
        (() => {
          const confirmBy = resolveRefundConfirmDeadline(appointment)
          return confirmBy ? (
            <p className="appt-refund-panel-hint warn">{formatRefundConfirmDeadline(confirmBy)}</p>
          ) : null
        })()}

      {appointment.refundStatus === 'proof_submitted' && appointment.refundProofUrl && (
        <div className="appt-refund-proof-preview">
          <ProofPreviewButton
            url={appointment.refundProofUrl}
            className="appt-refund-proof-link"
            alt="Tutor refund proof"
            icon="ph:receipt"
            label={
              appointment.refundProofReference
                ? `View tutor refund proof · Ref ${appointment.refundProofReference}`
                : 'View tutor refund proof'
            }
          />
        </div>
      )}

      {isPayer && canRequestDepositRefund(appointment) && !shouldAutoStartDeclineRefund(appointment) && (
        <button
          type="button"
          className="appt-refund-btn primary appt-refund-btn--centered"
          disabled={submitting}
          onClick={() => void handleRequestRefund()}
        >
          {tutorNoShowClaim
            ? `Tutor no-show — request refund (${refundAmountLabel(appointment)})`
            : `Request deposit refund (${refundAmountLabel(appointment)})`}
        </button>
      )}

      {isTutor && canSubmitRefundProof(appointment) && (
        <button
          type="button"
          className="appt-refund-btn primary appt-refund-btn--wide"
          onClick={() => setProofModalOpen(true)}
        >
          <Icon icon="ph:paper-plane-tilt" width={14} />
          Submit refund proof
        </button>
      )}

      {isPayer && canConfirmRefund(appointment) && (
        <div className="appt-refund-actions">
          <p className="appt-refund-dispute-hint">
            Tap <strong>I did not receive it</strong> to send this refund case to TutorHire admin. If you
            do nothing for <strong>{REFUND_CONFIRM_DEADLINE_HOURS} hours</strong>, this refund is marked received automatically. Use{' '}
            <strong>Report</strong> only for no-shows or misconduct — not as a substitute for disputing
            the refund here.
          </p>
          <button
            type="button"
            className="appt-refund-btn success appt-refund-btn--wide"
            disabled={submitting}
            onClick={() => void handleConfirm()}
          >
            <Icon icon="ph:check" width={14} />
            I received the refund
          </button>
          <button
            type="button"
            className="appt-refund-btn danger appt-refund-btn--wide"
            disabled={submitting}
            onClick={() => void handleDispute()}
          >
            I did not receive it
          </button>
          <input
            className="appt-refund-input"
            placeholder="Optional note if disputing…"
            value={disputeNote}
            onChange={(e) => setDisputeNote(e.target.value)}
          />
        </div>
      )}

      {appointment.refundStatus === 'disputed' && (
        <p className="appt-refund-panel-hint warn">
          This refund dispute is with TutorHire admin. No action needed unless contacted. To report
          separate misconduct (not the refund itself), use Report on this appointment.
        </p>
      )}

      {appointment.refundStatus === 'overdue' && isTutor && (
        <p className="appt-refund-panel-hint warn">
          You missed the deadline. Submit proof now or admin may take action on your account.
        </p>
      )}

      {error && <p className="appt-refund-error">{error}</p>}
      {message && <p className="appt-refund-success">{message}</p>}

      {isTutor && (
        <AppointmentRefundProofModal
          open={proofModalOpen}
          appointment={appointment}
          tutorId={actorId}
          onClose={() => setProofModalOpen(false)}
          onSubmitted={onUpdated}
        />
      )}
    </div>
  )
}
