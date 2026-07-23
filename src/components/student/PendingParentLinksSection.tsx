import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import {
  confirmParentStudentLink,
  getPendingLinksForStudent,
  rejectParentStudentLink,
} from '@/services/parentStudentLinks'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { STUDENT_PARENT_LINK_CONFIRM_LABEL } from '@/constants/platformLegal'
import type { ParentStudentLink } from '@/types/parentStudentLink'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface PendingParentLinksSectionProps {
  studentId: string
  onChanged?: () => void
  showToast: (message: string, icon?: string) => void
}

export function PendingParentLinksSection({
  studentId,
  onChanged,
  showToast,
}: PendingParentLinksSectionProps) {
  const [pending, setPending] = useState<ParentStudentLink[]>([])
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState<string | null>(null)
  const [confirmAcknowledged, setConfirmAcknowledged] = useState<Record<string, boolean>>({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setPending(await getPendingLinksForStudent(studentId))
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setLoading(false)
    }
  }, [showToast, studentId])

  useEffect(() => {
    void load()
  }, [load])

  async function handleConfirm(parentId: string) {
    if (!confirmAcknowledged[parentId]) {
      showToast('Please confirm the parent link acknowledgment first.', 'ph:warning')
      return
    }
    setActingId(parentId)
    try {
      await confirmParentStudentLink(studentId, parentId)
      showToast('Parent link confirmed', 'ph:check-circle-fill')
      await load()
      onChanged?.()
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setActingId(null)
    }
  }

  async function handleReject(parentId: string) {
    setActingId(parentId)
    try {
      await rejectParentStudentLink(studentId, parentId)
      showToast('Link request declined', 'ph:info')
      await load()
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setActingId(null)
    }
  }

  if (loading || pending.length === 0) return null

  return (
    <div style={{ marginTop: 8, marginBottom: 8 }}>
      {pending.map((link) => (
        <div
          key={link.id}
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            border: '1px solid rgba(6,182,212,.25)',
            background: 'rgba(6,182,212,.06)',
            marginBottom: 8,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
            {link.parentDisplayName} wants to link as your parent
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
            {link.parentEmail}
          </div>
          <label className="parent-link-confirm-ack">
            <input
              type="checkbox"
              checked={Boolean(confirmAcknowledged[link.parentId])}
              onChange={(e) =>
                setConfirmAcknowledged((current) => ({
                  ...current,
                  [link.parentId]: e.target.checked,
                }))
              }
            />
            <span>
              {STUDENT_PARENT_LINK_CONFIRM_LABEL}{' '}
              <Link to={STUDENT_ELIGIBILITY_PATH} target="_blank" rel="noopener noreferrer">
                Learn more
              </Link>
            </span>
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ fontSize: 12, padding: '6px 12px' }}
              disabled={actingId === link.parentId || !confirmAcknowledged[link.parentId]}
              onClick={() => void handleConfirm(link.parentId)}
            >
              <Icon icon="ph:check" style={{ fontSize: 14 }} />
              Confirm
            </button>
            <button
              type="button"
              style={{ fontSize: 12, padding: '6px 12px' }}
              disabled={actingId === link.parentId}
              onClick={() => void handleReject(link.parentId)}
            >
              Decline
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
