import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'

export interface UnlinkStudentTarget {
  uid: string
  displayName: string
  email: string
  gradeLabel: string
  initials: string
  color: string
  colorAlt: string
}

interface UnlinkStudentModalProps {
  student: UnlinkStudentTarget | null
  open: boolean
  submitting: boolean
  onClose: () => void
  onConfirm: () => void
}

export function UnlinkStudentModal({
  student,
  open,
  submitting,
  onClose,
  onConfirm,
}: UnlinkStudentModalProps) {
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    if (open) setConfirmed(false)
  }, [open, student?.uid])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!student) return null

  return (
    <div
      className={`parent-unlink-backdrop${open ? ' open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="presentation"
    >
      <div className="parent-unlink-modal" role="dialog" aria-modal="true" aria-labelledby="unlink-title">
        <div className="parent-unlink-head">
          <h3 id="unlink-title">Unlink Student</h3>
          <button type="button" className="parent-unlink-close" onClick={onClose} aria-label="Close">
            <Icon icon="ph:x" width={16} />
          </button>
        </div>
        <div className="parent-unlink-body">
          <div className="parent-unlink-student">
            <div
              className="parent-unlink-avatar"
              style={{
                background: `linear-gradient(135deg, ${student.color}, ${student.colorAlt})`,
              }}
            >
              {student.initials}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                {student.displayName}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                {student.email}
                {student.gradeLabel ? ` · ${student.gradeLabel}` : ''}
              </div>
            </div>
          </div>
          <div className="parent-unlink-warning">
            <Icon
              icon="ph:warning-circle-fill"
              style={{ color: '#f43f5e', fontSize: 20, flexShrink: 0, marginTop: 1 }}
            />
            <div>
              Unlinking this student will remove them from your dashboard. You won&apos;t be able to
              book sessions or view their progress anymore. The student&apos;s account and data will{' '}
              <strong style={{ color: 'var(--text-secondary)' }}>not</strong> be deleted.
            </div>
          </div>
          <label className="parent-unlink-check">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            I understand and want to unlink this student
          </label>
        </div>
        <div className="parent-unlink-foot">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="button"
            className="parent-unlink-btn"
            disabled={!confirmed || submitting}
            onClick={onConfirm}
          >
            <Icon icon={submitting ? 'ph:spinner' : 'ph:link-break'} width={13} className={submitting ? 'spin' : ''} />
            {submitting ? 'Unlinking...' : 'Unlink Student'}
          </button>
        </div>
      </div>
    </div>
  )
}
