import { Icon } from '@iconify/react'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import type { TutorSessionHistoryItem } from '@/utils/tutorSessionHistoryDisplay'
import { formatPeso } from '@/utils/tutorEarningsDisplay'
import { tutorStudentWorkspacePath } from '@/utils/profilePaths'

interface TutorSessionDetailModalProps {
  item: TutorSessionHistoryItem | null
  open: boolean
  onClose: () => void
}

export function TutorSessionDetailModal({ item, open, onClose }: TutorSessionDetailModalProps) {
  if (!open || !item) return null

  const scheduled = new Date(item.scheduledAt)

  return (
    <div
      className="tutor-sess-detail-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      role="presentation"
    >
      <div className="tutor-sess-detail-box" role="dialog" aria-modal="true" aria-label="Session details">
        <div className="tutor-sess-detail-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              className="tutor-sess-avatar"
              style={{
                width: 44,
                height: 44,
                background: item.avatarStyle.background,
                color: item.avatarStyle.color,
              }}
            >
              {item.initials}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                {item.subject}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                with{' '}
                <ProfileNameLink
                  to={tutorStudentWorkspacePath(item.studentId)}
                  onClick={onClose}
                >
                  {item.studentName}
                </ProfileNameLink>
              </div>
            </div>
          </div>
          <button
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-faint)',
              cursor: 'pointer',
              padding: 4,
            }}
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={20} />
          </button>
        </div>

        <div className="tutor-sess-detail-body">
          <div className="tutor-sess-detail-row">
            <span className="tutor-sess-detail-key">Date & time</span>
            <span className="tutor-sess-detail-val">
              {scheduled.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}{' '}
              · {item.time}
            </span>
          </div>
          <div className="tutor-sess-detail-row">
            <span className="tutor-sess-detail-key">Duration</span>
            <span className="tutor-sess-detail-val">{item.durationMinutes} minutes</span>
          </div>
          <div className="tutor-sess-detail-row">
            <span className="tutor-sess-detail-key">Mode</span>
            <span className="tutor-sess-detail-val">{item.modeLabel}</span>
          </div>
          <div className="tutor-sess-detail-row">
            <span className="tutor-sess-detail-key">Status</span>
            <span className="tutor-sess-detail-val">{item.statusLabel}</span>
          </div>
          {item.studentGrade && (
            <div className="tutor-sess-detail-row">
              <span className="tutor-sess-detail-key">Grade</span>
              <span className="tutor-sess-detail-val">{item.studentGrade}</span>
            </div>
          )}
          {item.rating !== null && (
            <div className="tutor-sess-detail-row">
              <span className="tutor-sess-detail-key">Session rating</span>
              <span className="tutor-sess-detail-val">{item.rating.toFixed(1)} / 5</span>
            </div>
          )}
          <div className="tutor-sess-detail-row">
            <span className="tutor-sess-detail-key">Collected</span>
            <span className="tutor-sess-detail-val">
              {item.historyStatus === 'completed' ? formatPeso(item.earnings) : '—'}
            </span>
          </div>
          {item.topic && (
            <div style={{ marginTop: 4 }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--text-faint)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: 6,
                }}
              >
                Notes
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
                {item.topic}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
