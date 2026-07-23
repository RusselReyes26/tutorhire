import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { RefundPolicySummary } from '@/components/booking/RefundPolicySummary'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import type { Appointment } from '@/types/appointment'
import type { UserRole } from '@/types'
import { getRefundOriginExplanation, refundStatusLabel } from '@/utils/refundFlow'

interface DepositRefundInfoButtonProps {
  role: UserRole
  appointment: Appointment
  /** Text-link style for card footers / refund panel corners. */
  minimal?: boolean
}

function readActiveShellClass(): string {
  if (document.querySelector('.student-shell')) return 'student-shell'
  if (document.querySelector('.parent-shell')) return 'parent-shell'
  if (document.querySelector('.tutor-shell')) return 'tutor-shell'
  return 'student-shell'
}

export function DepositRefundInfoButton({
  role,
  appointment,
  minimal = false,
}: DepositRefundInfoButtonProps) {
  const [open, setOpen] = useState(false)
  const [shellClass, setShellClass] = useState('student-shell')
  const theme = usePortalShellTheme(open)
  const origin = getRefundOriginExplanation(
    appointment,
    role === 'tutor' ? 'tutor' : 'learner',
  )

  useEffect(() => {
    if (open) setShellClass(readActiveShellClass())
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <button
        type="button"
        className={`session-rules-trigger${minimal ? ' session-rules-trigger--minimal' : ''}`}
        onClick={() => setOpen(true)}
      >
        {!minimal && <Icon icon="ph:arrow-counter-clockwise" width={14} aria-hidden />}
        <span>Deposit refund</span>
        {!minimal && <Icon icon="ph:arrow-square-out" width={13} aria-hidden />}
      </button>

      {open &&
        createPortal(
          <div
            className={`session-rules-modal-backdrop ${shellClass}`}
            data-theme={theme}
            role="presentation"
            onClick={() => setOpen(false)}
          >
            <div
              className="session-rules-modal session-rules-modal--refund"
              role="dialog"
              aria-modal="true"
              aria-labelledby="deposit-refund-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="session-rules-modal__header">
                <h2 id="deposit-refund-modal-title" className="session-rules-modal__title">
                  Deposit refund
                </h2>
                <button
                  type="button"
                  className="session-rules-modal__close"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                >
                  <Icon icon="ph:x" width={18} />
                </button>
              </div>
              <div className="session-rules-modal__body">
                {appointment.refundStatus && (
                  <p className="appt-refund-modal-status">
                    Status: <strong>{refundStatusLabel(appointment.refundStatus)}</strong>
                  </p>
                )}
                {origin && (
                  <div className="appt-refund-origin" style={{ marginBottom: 12 }}>
                    <div className="appt-refund-origin-title">
                      <Icon icon="ph:info-fill" width={14} />
                      Why this refund
                    </div>
                    <p className="appt-refund-origin-label">{origin.title}</p>
                    <p className="appt-refund-origin-reason">{origin.reason}</p>
                  </div>
                )}
                <RefundPolicySummary role={role} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
