import { useEffect, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import {
  STUDENT_CANCELLATION_NOTICE_HOURS,
  STUDENT_NO_SHOW_LATE_MINUTES,
} from '@/constants/studentNoShowPolicy'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'
import { LegalPolicyModal, type LegalPolicyModalKind } from '@/components/legal/LegalPolicyModal'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import type { UserRole } from '@/types'

interface SessionRulesCardProps {
  role: UserRole
  compact?: boolean
  /** Opens rules in a modal instead of expanding inline. */
  asModal?: boolean
  /** Text-link style for card footers / refund panel corners. */
  minimal?: boolean
}

function readActiveShellClass(): string {
  if (document.querySelector('.student-shell')) return 'student-shell'
  if (document.querySelector('.parent-shell')) return 'parent-shell'
  if (document.querySelector('.tutor-shell')) return 'tutor-shell'
  return 'student-shell'
}

function SessionRulesBody({
  isTutor,
  onOpenPolicy,
}: {
  isTutor: boolean
  onOpenPolicy: (kind: LegalPolicyModalKind, event?: MouseEvent) => void
}) {
  return (
    <>
      <ul className="session-rules-card__list">
        {isTutor ? (
          <>
            <li>
              If you cancel or no-show, refund any deposit within 48 hours and upload proof in
              Appointments.
            </li>
            <li>
              Student no-show: you may keep the deposit; {STUDENT_NO_SHOW_LATE_MINUTES}+ min late
              without notice may count as no-show.
            </li>
          </>
        ) : (
          <>
            <li>
              Cancel or reschedule at least {STUDENT_CANCELLATION_NOTICE_HOURS} hours ahead unless you
              and your tutor agree otherwise.
            </li>
            <li>
              Missing a session or arriving {STUDENT_NO_SHOW_LATE_MINUTES}+ minutes late without notice
              may be treated as a no-show — the tutor may keep your deposit.
            </li>
            <li>
              If your tutor cancels, request a refund in Appointments; they must send proof within 48
              hours.
            </li>
          </>
        )}
      </ul>
      <SuspensionBanRefundEffectNote
        variant="inline"
        onOpenClause={(event) => onOpenPolicy('suspension-ban-refund', event)}
      />
      <div className="session-rules-card__links">
        <button
          type="button"
          className="session-rules-card__link"
          onClick={(event) => onOpenPolicy('session-safety', event)}
        >
          Safety &amp; conduct
        </button>
        <span aria-hidden>·</span>
        <button
          type="button"
          className="session-rules-card__link"
          onClick={(event) => onOpenPolicy('student-no-show', event)}
        >
          No-show policy
        </button>
        <span aria-hidden>·</span>
        <button
          type="button"
          className="session-rules-card__link"
          onClick={(event) =>
            onOpenPolicy(isTutor ? 'tutor-refund' : 'booking-payment', event)
          }
        >
          {isTutor ? 'Refund policy' : 'Payment terms'}
        </button>
      </div>
    </>
  )
}

export function SessionRulesCard({
  role,
  compact = false,
  asModal = false,
  minimal = false,
}: SessionRulesCardProps) {
  const isTutor = role === 'tutor'
  const title = isTutor ? 'Session obligations' : 'Session rules'
  const [openPolicy, setOpenPolicy] = useState<LegalPolicyModalKind | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [shellClass, setShellClass] = useState('student-shell')
  const theme = usePortalShellTheme(modalOpen)

  function openPolicyModal(kind: LegalPolicyModalKind, event?: MouseEvent) {
    event?.preventDefault()
    event?.stopPropagation()
    setOpenPolicy(kind)
  }

  useEffect(() => {
    if (modalOpen) setShellClass(readActiveShellClass())
  }, [modalOpen])

  useEffect(() => {
    if (!modalOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !openPolicy) setModalOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [modalOpen, openPolicy])

  if (asModal) {
    return (
      <>
        <button
          type="button"
          className={`session-rules-trigger${minimal ? ' session-rules-trigger--minimal' : ''}`}
          onClick={() => setModalOpen(true)}
        >
          {!minimal && <Icon icon="ph:info-fill" width={14} aria-hidden />}
          <span>{title}</span>
          {!minimal && <Icon icon="ph:arrow-square-out" width={13} aria-hidden />}
        </button>

        {modalOpen &&
          createPortal(
            <div
              className={`session-rules-modal-backdrop ${shellClass}`}
              data-theme={theme}
              role="presentation"
              onClick={() => setModalOpen(false)}
            >
              <div
                className="session-rules-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="session-rules-modal-title"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="session-rules-modal__header">
                  <h2 id="session-rules-modal-title" className="session-rules-modal__title">
                    {title}
                  </h2>
                  <button
                    type="button"
                    className="session-rules-modal__close"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close"
                  >
                    <Icon icon="ph:x" width={18} />
                  </button>
                </div>
                <div className="session-rules-modal__body">
                  <SessionRulesBody isTutor={isTutor} onOpenPolicy={openPolicyModal} />
                </div>
              </div>
            </div>,
            document.body,
          )}

        <LegalPolicyModal kind={openPolicy} onClose={() => setOpenPolicy(null)} />
      </>
    )
  }

  return (
    <div className={`session-rules-card${compact ? ' session-rules-card--compact' : ''}`}>
      <div className="session-rules-card__head">
        <Icon icon="ph:info-fill" width={14} aria-hidden />
        <span>{title}</span>
      </div>
      <SessionRulesBody isTutor={isTutor} onOpenPolicy={openPolicyModal} />
      <LegalPolicyModal kind={openPolicy} onClose={() => setOpenPolicy(null)} />
    </div>
  )
}
