import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { refundAmountLabel } from '@/utils/refundFlow'
import type { Appointment } from '@/types/appointment'

export type TutorSessionOutcomeKind = 'complete' | 'student_no_show' | 'cancel_refund'

interface TutorSessionOutcomeModalProps {
  open: boolean
  kind: TutorSessionOutcomeKind | null
  appointment: Appointment | null
  submitting?: boolean
  onClose: () => void
  onConfirm: () => void
}

function copyFor(
  kind: TutorSessionOutcomeKind,
  appointment: Appointment,
): {
  title: string
  body: string
  confirmLabel: string
  requireCheckbox: boolean
  checkboxLabel?: string
  icon: string
  tone: 'success' | 'warn' | 'danger'
} {
  if (kind === 'complete') {
    return {
      title: 'Mark session completed',
      body: `Confirm that your session with ${appointment.studentName} took place as scheduled.`,
      confirmLabel: 'Mark completed',
      requireCheckbox: true,
      checkboxLabel: 'I confirm this session took place',
      icon: 'ph:check-circle',
      tone: 'success',
    }
  }
  if (kind === 'student_no_show') {
    return {
      title: 'Mark student no-show',
      body: `${appointment.studentName} did not attend. The session will be closed and you may keep the deposit. The student can dispute via Report if they disagree.`,
      confirmLabel: 'Confirm student no-show',
      requireCheckbox: false,
      icon: 'ph:user-minus',
      tone: 'warn',
    }
  }
  return {
    title: 'Cancel & refund student',
    body: `You could not deliver this session. It will be cancelled${
      appointment.amountRequiredNow > 0
        ? ` and a ${refundAmountLabel(appointment)} deposit refund will start (upload GCash/Maya proof within 48 hours)`
        : ''
    }.`,
    confirmLabel: 'Cancel & start refund',
    requireCheckbox: false,
    icon: 'ph:arrow-counter-clockwise',
    tone: 'danger',
  }
}

export function TutorSessionOutcomeModal({
  open,
  kind,
  appointment,
  submitting = false,
  onClose,
  onConfirm,
}: TutorSessionOutcomeModalProps) {
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    if (!open) setConfirmed(false)
  }, [open, kind])

  if (!open || !kind || !appointment) return null

  const copy = copyFor(kind, appointment)
  const canSubmit = !copy.requireCheckbox || confirmed

  return (
    <div
      className={`tutor-appt-modal-backdrop${open ? ' open' : ''}`}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div
        className={`tutor-appt-modal-box tutor-appt-modal-box--outcome tutor-appt-modal-box--${copy.tone}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutor-session-outcome-title"
      >
        <header className="tutor-session-outcome-header">
          <div className="tutor-session-outcome-header-main">
            <span className={`tutor-session-outcome-icon tone-${copy.tone}`} aria-hidden>
              <Icon icon={copy.icon} width={22} />
            </span>
            <div>
              <h2 className="tutor-appt-modal-title" id="tutor-session-outcome-title">
                {copy.title}
              </h2>
              <p className="tutor-appt-modal-subtitle">
                {appointment.subject} · {appointment.studentName}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="tutor-appt-modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={18} />
          </button>
        </header>

        <div className="tutor-session-outcome-body">
          <p className="tutor-appt-modal-notes">{copy.body}</p>

          {copy.requireCheckbox && copy.checkboxLabel ? (
            <label className="tutor-session-outcome-check">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                disabled={submitting}
              />
              <span>{copy.checkboxLabel}</span>
            </label>
          ) : null}
        </div>

        <div className="tutor-appt-modal-actions tutor-session-outcome-actions">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
            Back
          </button>
          <button
            type="button"
            className={
              kind === 'cancel_refund' || kind === 'student_no_show'
                ? 'tutor-appt-btn-decline'
                : 'tutor-appt-btn-confirm'
            }
            disabled={!canSubmit || submitting}
            onClick={onConfirm}
          >
            <Icon icon={copy.icon} width={14} />
            {submitting ? 'Saving…' : copy.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
