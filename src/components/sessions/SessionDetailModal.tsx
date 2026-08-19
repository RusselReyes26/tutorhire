import { Icon } from '@iconify/react'
import { AppointmentPolicyLinks } from '@/components/appointments/AppointmentPolicyLinks'
import { AppointmentRefundPanel } from '@/components/booking/AppointmentRefundPanel'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import type { UserRole } from '@/types'
import type { SessionItem } from '@/utils/sessionDisplay'
import { getElapsedLabel, getSessionSubjectMeta } from '@/utils/sessionDisplay'
import { tutorPublicProfilePath } from '@/utils/profilePaths'
import { shouldShowRefundPanel } from '@/utils/refundFlow'
import { SessionJoinLink, SessionModeTag, SessionStatusBadge } from './SessionParts'

interface SessionDetailModalProps {
  session: SessionItem | null
  elapsed?: string
  open: boolean
  actorId?: string
  role?: UserRole
  onClose: () => void
  onRefundUpdated?: () => void
}

export function SessionDetailModal({
  session,
  elapsed,
  open,
  actorId,
  role,
  onClose,
  onRefundUpdated,
}: SessionDetailModalProps) {
  if (!session) return null

  const meta = getSessionSubjectMeta(session.subject)
  const liveElapsed =
    elapsed ?? (session.startedAt ? getElapsedLabel(session.startedAt) : '')
  const showRefund =
    Boolean(actorId && role && onRefundUpdated) && shouldShowRefundPanel(session.appointment)

  return (
    <div
      className={`sess-modal-backdrop${open ? ' open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="presentation"
    >
      <div className="sess-modal-box" role="dialog" aria-modal="true" aria-label="Session details">
        <div className="sess-modal-head">
          <div className="sess-modal-head-left">
            <div className="sess-subject-icon" style={{ background: meta.gradient, width: 48, height: 48 }}>
              <Icon
                icon={session.mode === 'Online' ? 'ph:video-camera-fill' : 'ph:map-pin-fill'}
                style={{ color: meta.color, fontSize: 22 }}
              />
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-primary)' }}>
                {session.subject}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                with{' '}
                <ProfileNameLink
                  to={tutorPublicProfilePath(session.appointment.tutorId)}
                  onClick={onClose}
                >
                  {session.tutor}
                </ProfileNameLink>
              </div>
            </div>
          </div>
          <button type="button" className="sess-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="ph:x" width={20} />
          </button>
        </div>

        <div className="sess-modal-badges">
          <SessionStatusBadge status={session.status} />
          <SessionModeTag mode={session.mode} />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 12px',
              borderRadius: 8,
              fontSize: 11,
              fontWeight: 500,
              background: 'var(--bg-hover)',
              color: 'var(--text-muted)',
            }}
          >
            <Icon icon="ph:timer" width={11} />
            {session.duration} min
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 12px',
              borderRadius: 8,
              fontSize: 11,
              fontWeight: 500,
              background: 'var(--bg-hover)',
              color: 'var(--text-muted)',
            }}
          >
            <Icon icon="ph:calendar" width={11} />
            {session.date} at {session.time}
          </span>
        </div>

        {session.status === 'declined' && (
          <div className="sess-alert sess-alert-declined" style={{ marginTop: 16 }}>
            <Icon icon="ph:x-circle" width={14} />
            This session request was declined by the tutor.
          </div>
        )}

        <div className="sess-modal-section-label">Session Notes</div>
        <p className="sess-modal-notes">{session.notes || 'No notes for this session.'}</p>

        <div className="sess-modal-section-label">Location</div>
        <div className="sess-modal-location">
          <Icon
            icon={session.mode === 'Online' ? 'ph:video-camera' : 'ph:map-pin'}
            width={15}
            style={{ color: 'var(--text-faint)' }}
          />
          {session.location || 'N/A'}
        </div>

        {showRefund && actorId && role && onRefundUpdated && (
          <AppointmentRefundPanel
            appointment={session.appointment}
            role={role}
            actorId={actorId}
            onUpdated={onRefundUpdated}
            variant="elevated"
            hidePolicySummary
          />
        )}

        {actorId && role && (
          <AppointmentPolicyLinks
            role={role}
            appointment={session.appointment}
            showSessionRules={session.status === 'upcoming' || session.status === 'live'}
            showDepositRefund={Boolean(showRefund)}
          />
        )}

        {session.status === 'completed' && (
          <div className="sess-modal-summary">
            <div className="sess-modal-section-label">Session Summary</div>
            <div className="sess-modal-summary-grid">
              <div className="sess-modal-summary-item">
                <div className="sess-modal-summary-label">Duration</div>
                <div className="sess-modal-summary-value">{session.duration} min</div>
              </div>
            </div>
          </div>
        )}

        {session.canJoin && role !== 'parent' && (
          <div className="sess-modal-live-box" style={{ marginTop: 20 }}>
            <div className="sess-live-dot" style={{ margin: '0 auto 10px' }} />
            <div className="sess-modal-live-title">Session is Live</div>
            <div className="sess-modal-live-elapsed">{liveElapsed}</div>
            <SessionJoinLink sessionId={session.id} className="sess-action-btn join">
              <Icon icon="ph:video-camera-fill" width={14} />
              Join Now
            </SessionJoinLink>
          </div>
        )}
        {session.status === 'live' && role === 'parent' && (
          <div className="sess-modal-live-box" style={{ marginTop: 20 }}>
            <div className="sess-live-dot" style={{ margin: '0 auto 10px' }} />
            <div className="sess-modal-live-title">Session is Live</div>
            <div className="sess-modal-live-elapsed">{liveElapsed}</div>
            <p style={{ marginTop: 10, fontSize: 13 }}>
              Your child joins from their student account. You can still view the booking, pay, and message.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
