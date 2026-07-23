import { useState } from 'react'
import { Icon } from '@iconify/react'
import { useAuth } from '@/context/AuthContext'
import {
  ADMIN_SUSPENSION_DAY_OPTIONS,
  applyAdminAccountSuspension,
  type AdminSuspensionDays,
} from '@/services/adminSuspension'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface AdminApplySuspensionModalProps {
  user: AppUser
  tutor?: TutorProfile
  onClose: () => void
  onApplied: () => void
  showToast: (message: string, icon?: string) => void
}

export function AdminApplySuspensionModal({
  user,
  tutor,
  onClose,
  onApplied,
  showToast,
}: AdminApplySuspensionModalProps) {
  const { profile } = useAuth()
  const [days, setDays] = useState<AdminSuspensionDays>(3)
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  const targetLabel =
    user.role === 'tutor'
      ? 'hidden from Find Tutors'
      : user.role === 'parent'
        ? 'unable to book for linked children'
        : 'unable to book sessions'

  async function handleApply() {
    if (!profile) return
    setActing(true)
    setError('')
    try {
      const result = await applyAdminAccountSuspension(user, tutor, profile.uid, {
        days,
        note: note.trim() || undefined,
      })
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
        aria-labelledby="admin-apply-suspension-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-verif-modal-header">
          <h3 id="admin-apply-suspension-title">Suspend account</h3>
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
                {user.displayName}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'capitalize' }}>
                {user.role} · will be {targetLabel}
              </div>
            </div>
          </div>

          {!confirm ? (
            <>
              <label className="admin-suspension-field">
                <span>Duration</span>
                <select
                  className="admin-users-select"
                  value={days}
                  onChange={(event) => setDays(Number(event.target.value) as AdminSuspensionDays)}
                  disabled={acting}
                >
                  {ADMIN_SUSPENSION_DAY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option} days
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-suspension-field">
                <span>Internal note (optional)</span>
                <textarea
                  className="admin-suspension-note"
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Reason for suspension — visible to admins only"
                  disabled={acting}
                  maxLength={500}
                />
              </label>

              {user.role === 'tutor' && (tutor?.noShowSuspensionCount ?? 0) >= 2 && (
                <p className="admin-suspension-warning">
                  <Icon icon="ph:warning-circle" width={16} />
                  This will be offense #{(tutor?.noShowSuspensionCount ?? 0) + 1}. Tutors on a 3rd
                  offense are also unverified.
                </p>
              )}
            </>
          ) : (
            <div className="admin-suspension-lift-confirm">
              <Icon icon="ph:warning-circle" width={18} style={{ color: 'var(--warning-text, #f59e0b)', flexShrink: 0 }} />
              <p>
                Suspend <strong>{user.displayName}</strong> for <strong>{days} days</strong>?
                {user.role === 'tutor'
                  ? ' They will be hidden from Find Tutors until the suspension ends.'
                  : ' They will not be able to book sessions until the suspension ends.'}
              </p>
            </div>
          )}

          {error && (
            <p style={{ fontSize: 12, color: 'var(--danger-text)', marginTop: 12 }}>{error}</p>
          )}
        </div>

        <div className="admin-verif-modal-footer">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={acting}>
            Cancel
          </button>
          {confirm ? (
            <button
              type="button"
              className="admin-verif-btn-decline"
              onClick={() => void handleApply()}
              disabled={acting || !profile}
            >
              <Icon icon="ph:prohibit" style={{ fontSize: 14 }} />
              {acting ? 'Suspending…' : 'Confirm suspension'}
            </button>
          ) : (
            <button
              type="button"
              className="admin-verif-btn-decline"
              onClick={() => setConfirm(true)}
              disabled={acting}
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
