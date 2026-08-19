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

interface SessionCardProps {
  session: SessionItem
  elapsed?: string
  actorId: string
  role: UserRole
  onViewDetail: (session: SessionItem) => void
  onCancel: (session: SessionItem) => void
  onReschedule: (session: SessionItem) => void
  onRefundUpdated: () => void
}

export function SessionCard({
  session,
  elapsed,
  actorId,
  role,
  onViewDetail,
  onCancel,
  onReschedule,
  onRefundUpdated,
}: SessionCardProps) {
  const meta = getSessionSubjectMeta(session.subject)
  const isLive = session.status === 'live'
  const isUpcoming = session.status === 'upcoming'
  const showRefund = shouldShowRefundPanel(session.appointment)
  const tutorProfilePath = tutorPublicProfilePath(session.appointment.tutorId)
  const dimmed =
    (session.status === 'missed' ||
      session.status === 'cancelled' ||
      session.status === 'declined') &&
    !showRefund
  const liveElapsed =
    elapsed ?? (session.startedAt ? getElapsedLabel(session.startedAt) : '')

  return (
    <div className={`sess-card${isLive ? ' live' : ''}${dimmed ? ' dimmed' : ''}`}>
      {isLive && (
        <div className="sess-live-banner">
          <div className="sess-live-banner-left">
            <span className="sess-live-dot" />
            <span className="sess-live-banner-label">LIVE NOW</span>
          </div>
          <span className="sess-live-elapsed">{liveElapsed}</span>
        </div>
      )}

      <div className="sess-card-body">
        <div className="sess-card-head">
          <div className="sess-card-head-left">
            <div className="sess-subject-icon" style={{ background: meta.gradient }}>
              <Icon
                icon={session.mode === 'Online' ? 'ph:video-camera-fill' : 'ph:map-pin-fill'}
                style={{ color: meta.color, fontSize: 20 }}
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="sess-card-subject">{session.subject}</div>
              <div className="sess-card-meta">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span
                    className="sess-tutor-avatar"
                    style={{ background: `${meta.color}18`, color: meta.color }}
                  >
                    {session.tutorInit}
                  </span>
                  <ProfileNameLink to={tutorProfilePath}>{session.tutor}</ProfileNameLink>
                </span>
                <span style={{ color: 'var(--text-ghost)' }}>·</span>
                <span>
                  {session.date} · {session.time}
                </span>
              </div>
            </div>
          </div>
          <SessionStatusBadge status={session.status} />
        </div>

        {session.notes && <p className="sess-notes">{session.notes}</p>}

        <div className="sess-meta-row">
          <SessionModeTag mode={session.mode} />
          <span className="sess-meta-chip">
            <Icon icon="ph:timer" width={11} />
            {session.duration} min
          </span>
          {session.location && (
            <span className="sess-meta-chip">
              <Icon icon="ph:map-pin" width={11} />
              {session.location}
            </span>
          )}
        </div>

        {session.status === 'missed' && (
          <div className="sess-alert sess-alert-missed">
            <Icon icon="ph:warning-fill" width={14} />
            You did not join this session
          </div>
        )}

        {session.status === 'cancelled' && (
          <div className="sess-alert sess-alert-cancelled">
            <Icon icon="ph:info" width={14} />
            {session.notes || 'This session was cancelled'}
          </div>
        )}

        {session.status === 'declined' && (
          <div className="sess-alert sess-alert-declined">
            <Icon icon="ph:x-circle" width={14} />
            Declined by the tutor
            {showRefund ? ' — deposit refund in progress' : ''}
          </div>
        )}

        {showRefund && (
          <AppointmentRefundPanel
            appointment={session.appointment}
            role={role}
            actorId={actorId}
            onUpdated={onRefundUpdated}
            variant="elevated"
            hidePolicySummary
          />
        )}

        <AppointmentPolicyLinks
          role={role}
          appointment={session.appointment}
          showSessionRules={isUpcoming || isLive}
          showDepositRefund={showRefund}
        />
      </div>

      <div className="sess-card-footer">
        <button
          type="button"
          className="sess-action-btn sm"
          onClick={() => onViewDetail(session)}
        >
          <Icon icon="ph:eye" width={13} />
          Details
        </button>

        {session.canJoin && role !== 'parent' && (
          <SessionJoinLink sessionId={session.id}>
            <Icon icon="ph:video-camera-fill" width={14} />
            Join Session
          </SessionJoinLink>
        )}

        {isUpcoming && (
          <button
            type="button"
            className="sess-action-btn sm danger"
            onClick={() => onCancel(session)}
          >
            <Icon icon="ph:x" width={13} />
            Cancel
          </button>
        )}

        {session.status === 'missed' && (
          <button
            type="button"
            className="sess-action-btn sm"
            onClick={() => onReschedule(session)}
          >
            <Icon icon="ph:arrow-counter-clockwise" width={13} />
            Reschedule
          </button>
        )}
      </div>
    </div>
  )
}
