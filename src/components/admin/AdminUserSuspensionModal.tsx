import { useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import { liftAccountSuspension } from '@/services/adminSuspension'
import { getUserProfile } from '@/services/users'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import {
  formatAdminSuspensionDate,
  getAdminSuspensionDetails,
} from '@/utils/adminSuspensionDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface AdminUserSuspensionModalProps {
  user: AppUser
  tutor?: TutorProfile
  onClose: () => void
  onLifted: () => void
  showToast: (message: string, icon?: string) => void
}

export function AdminUserSuspensionModal({
  user,
  tutor,
  onClose,
  onLifted,
  showToast,
}: AdminUserSuspensionModalProps) {
  const details = getAdminSuspensionDetails(user, tutor)
  const [appliedByName, setAppliedByName] = useState<string | null>(null)
  const [confirmLift, setConfirmLift] = useState(false)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!details?.appliedByUid) {
      setAppliedByName(null)
      return
    }

    let cancelled = false
    void getUserProfile(details.appliedByUid)
      .then((profile) => {
        if (!cancelled) setAppliedByName(profile?.displayName ?? 'Admin')
      })
      .catch(() => {
        if (!cancelled) setAppliedByName('Admin')
      })

    return () => {
      cancelled = true
    }
  }, [details?.appliedByUid])

  if (!details) return null

  async function handleLiftSuspension() {
    setActing(true)
    setError('')
    try {
      await liftAccountSuspension(user, tutor)
      showToast(`${user.displayName}'s suspension has been lifted.`, 'ph:check-circle')
      onLifted()
      onClose()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  return (
    <div
      className="admin-verif-modal-overlay active"
      onClick={(event) => {
        if (!acting && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="admin-verif-modal"
        role="dialog"
        aria-labelledby="admin-suspension-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-verif-modal-header">
          <h3 id="admin-suspension-title">Suspension details</h3>
          <button
            type="button"
            className="admin-verif-modal-close"
            onClick={onClose}
            disabled={acting}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={16} />
          </button>
        </div>

        <div className="admin-verif-modal-body">
          <div className="admin-suspension-user">
            <Icon icon="ph:prohibit" width={20} style={{ color: 'var(--danger-text)', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                {details.userName}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'capitalize' }}>
                {details.role}
                {details.target === 'tutor'
                  ? ' · hidden from Find Tutors'
                  : details.target === 'parent'
                    ? ' · parent booking restricted'
                    : ' · booking banned'}
              </div>
            </div>
          </div>

          <dl className="admin-suspension-details">
            <DetailRow label="Cause" value={details.cause} />
            <DetailRow label="Offense" value={`#${details.offenseNumber} (${details.durationDays} days)`} />
            <DetailRow label="Started" value={formatAdminSuspensionDate(details.startedAt)} />
            <DetailRow label="Ends" value={details.endsAtLabel} />
            <DetailRow label="Time remaining" value={details.remainingLabel} highlight />
            {appliedByName && <DetailRow label="Applied by" value={appliedByName} />}
            {details.adminNote && <DetailRow label="Admin note" value={details.adminNote} />}
          </dl>

          <p className="admin-suspension-summary">{details.summary}</p>

          {confirmLift ? (
            <div className="admin-suspension-lift-confirm">
              <Icon icon="ph:warning-circle" width={18} style={{ color: 'var(--warning-text, #f59e0b)', flexShrink: 0 }} />
              <p>
                Lift this suspension early? <strong>{details.userName}</strong> will regain access
                immediately. Offense history is kept for future escalations.
              </p>
            </div>
          ) : null}

          {error && (
            <p style={{ fontSize: 12, color: 'var(--danger-text)', marginTop: 12 }}>{error}</p>
          )}
        </div>

        <div className="admin-verif-modal-footer">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={acting}>
            Close
          </button>
          {confirmLift ? (
            <button
              type="button"
              className="admin-suspension-btn-lift"
              onClick={() => void handleLiftSuspension()}
              disabled={acting}
            >
              <Icon icon="ph:check-circle-fill" style={{ fontSize: 14 }} />
              {acting ? 'Lifting…' : 'Confirm lift'}
            </button>
          ) : (
            <button
              type="button"
              className="admin-verif-btn-decline"
              onClick={() => setConfirmLift(true)}
              disabled={acting}
            >
              <Icon icon="ph:arrow-counter-clockwise" style={{ fontSize: 14 }} />
              Lift suspension
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function DetailRow({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="admin-suspension-detail-row">
      <dt>{label}</dt>
      <dd style={highlight ? { color: 'var(--danger-text)', fontWeight: 600 } : undefined}>{value}</dd>
    </div>
  )
}
