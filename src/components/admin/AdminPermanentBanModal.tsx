import { useState } from 'react'
import { Icon } from '@iconify/react'
import { useAuth } from '@/context/AuthContext'
import { applyPermanentAccountBan } from '@/services/accountBan'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface AdminPermanentBanModalProps {
  user: AppUser
  tutor?: TutorProfile
  onClose: () => void
  onApplied: () => void
  showToast: (message: string, icon?: string) => void
}

export function AdminPermanentBanModal({
  user,
  tutor,
  onClose,
  onApplied,
  showToast,
}: AdminPermanentBanModalProps) {
  const { profile } = useAuth()
  const [reason, setReason] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  async function handleBan() {
    if (!profile) return
    setActing(true)
    setError('')
    try {
      const result = await applyPermanentAccountBan(user, tutor, profile.uid, reason)
      showToast(result.summary, 'ph:prohibit')
      onApplied()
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
        aria-labelledby="admin-ban-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-verif-modal-header">
          <h3 id="admin-ban-title">Permanent ban</h3>
          <button type="button" className="admin-verif-modal-close" onClick={onClose} disabled={acting} aria-label="Close">
            <Icon icon="ph:x" width={16} />
          </button>
        </div>

        <div className="admin-verif-modal-body">
          <div className="admin-suspension-user">
            <Icon icon="ph:prohibit" width={20} style={{ color: 'var(--danger-text)', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{user.displayName}</div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'capitalize' }}>{user.role}</div>
            </div>
          </div>

          {!confirm ? (
            <label className="admin-suspension-field">
              <span>Ban reason (required)</span>
              <textarea
                className="admin-suspension-note"
                rows={4}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe why this account is permanently banned"
                disabled={acting}
                maxLength={1000}
              />
            </label>
          ) : (
            <div className="admin-suspension-lift-confirm">
              <Icon icon="ph:warning-circle" width={18} style={{ color: 'var(--danger-text)', flexShrink: 0 }} />
              <p>
                Permanently ban <strong>{user.displayName}</strong>? They will lose booking, listing, and messaging
                access. This can only be reversed by an administrator.
              </p>
            </div>
          )}

          {error && <p style={{ fontSize: 12, color: 'var(--danger-text)', marginTop: 12 }}>{error}</p>}
        </div>

        <div className="admin-verif-modal-footer">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={acting}>
            Cancel
          </button>
          {confirm ? (
            <button
              type="button"
              className="admin-verif-btn-decline"
              onClick={() => void handleBan()}
              disabled={acting || !profile || !reason.trim()}
            >
              {acting ? 'Banning…' : 'Confirm permanent ban'}
            </button>
          ) : (
            <button
              type="button"
              className="admin-verif-btn-decline"
              onClick={() => setConfirm(true)}
              disabled={acting || !reason.trim()}
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
