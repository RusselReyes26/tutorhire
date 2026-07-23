import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { ParentRelationshipBadge } from '@/components/parent/ParentRelationshipBadge'
import {
  confirmParentStudentLink,
  getPendingLinksForStudent,
  rejectParentStudentLink,
} from '@/services/parentStudentLinks'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { STUDENT_PARENT_LINK_CONFIRM_LABEL } from '@/constants/platformLegal'
import {
  getParentStudentRelationshipOption,
} from '@/constants/parentStudentRelationship'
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
      {pending.map((link) => {
        const rel = getParentStudentRelationshipOption(link.relationship)
        return (
          <div
            key={link.id}
            className="student-pending-parent-card"
            style={{
              padding: '14px 14px',
              borderRadius: 12,
              border: `1px solid ${rel.color}40`,
              background: `linear-gradient(135deg, ${rel.tint}, rgba(6,182,212,.04))`,
              marginBottom: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 10 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background: `linear-gradient(135deg, ${rel.color}, ${rel.color}cc)`,
                  color: '#fff',
                  boxShadow: `0 6px 14px ${rel.color}33`,
                }}
              >
                <Icon icon={rel.icon} width={18} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 650, color: 'var(--text-primary)' }}>
                    {link.parentDisplayName}
                  </span>
                  <ParentRelationshipBadge relationship={link.relationship} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  Wants to link as <strong style={{ color: rel.color }}>{rel.studentPhrase}</strong>
                  {link.parentEmail ? ` · ${link.parentEmail}` : ''}
                </div>
                {link.createdAt ? (
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>
                    Requested{' '}
                    {new Date(link.createdAt).toLocaleString('en-PH', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </div>
                ) : null}
              </div>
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
                Confirm as {rel.shortLabel}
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
        )
      })}
    </div>
  )
}
