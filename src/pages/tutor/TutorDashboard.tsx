import { type CSSProperties } from 'react'
import { AnnouncementsPanel } from '@/components/AnnouncementsPanel'
import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { useTutorShell } from '@/context/TutorShellContext'
import { VerificationStatusBadge } from '@/components/VerificationStatusBadge'
import {
  formatHeaderDate,
  formatMessageTime,
  formatSessionWhen,
  getAvatarStyle,
  getGreeting,
  getInitials,
  formatDuration,
} from '@/utils/studentUi'
import { isSessionJoinWindow, supportsVideoSession } from '@/utils/sessionVideo'
import type { Appointment } from '@/types/appointment'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { UnverifiedTutorBanner } from '@/components/UnverifiedTutorBanner'
import { AccountBannedBanner } from '@/components/AccountBannedBanner'
import { TutorSuspendedBanner } from '@/components/TutorSuspendedBanner'
import { useAuth } from '@/context/AuthContext'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { SessionReminderBanner } from '@/components/SessionReminderBanner'
import { DoorBalanceNudgeBanner } from '@/components/booking/DoorBalanceNudgeBanner'
import { useDoorBalanceNudge } from '@/hooks/useDoorBalanceNudge'
import { useNextSessionReminder } from '@/hooks/useNextSessionReminder'

function isUpcoming(appointment: Appointment): boolean {
  return (
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    new Date(appointment.scheduledAt).getTime() > Date.now()
  )
}

export function TutorDashboard() {
  const {
    loading,
    tutor,
    verified,
    upcomingCount,
    upcomingThisWeek,
    pendingRequests,
    assignmentsToGrade,
    unreadMessages,
    appointments,
    messagePreviews,
  } = useTutorShell()
  const { profile } = useAuth()
  const { session: reminderSession, loading: reminderLoading } = useNextSessionReminder()
  const { nudgeAppointment, loading: nudgeLoading } = useDoorBalanceNudge(appointments)

  const displayName = tutor?.displayName ?? 'Tutor'
  const upcomingSessions = appointments
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 3)

  const pendingBookingRequests = appointments
    .filter((a) => a.status === 'pending')
    .slice(0, 3)

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading workspace..." size="sm" variant="tutor" />
      </div>
    )
  }

  return (
    <>
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, minWidth: 0 }}>
            {tutor ? (
              <TutorProfileAvatar tutor={tutor} alt="" className="tutor-dashboard-welcome-avatar" />
            ) : (
              <div className="tutor-dashboard-welcome-avatar" style={{ background: 'var(--surface-elevated)' }} />
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>{getGreeting()}</span>
                <span style={{ color: 'var(--text-ghost)' }}>·</span>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-faint)' }}>
                  {formatHeaderDate()}
                </span>
              </div>
              <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.2 }}>
                Tutor workspace, <span className="shimmer-text">{displayName}</span>
              </h1>
              <p style={{ fontSize: 13, marginTop: 6, color: 'var(--text-faint)' }}>
                {verified ? (
                  <>
                    You have{' '}
                    <span style={{ color: '#06b6d4', fontWeight: 500 }}>
                      {upcomingThisWeek} upcoming session{upcomingThisWeek === 1 ? '' : 's'}
                    </span>{' '}
                    this week.
                  </>
                ) : (
                  'Complete your profile and verification to start accepting bookings.'
                )}
              </p>
            </div>
          </div>
          <Link to="/tutor/profile?mode=edit" className="btn-primary">
            <Icon icon="ph:user-circle" width={14} />
            My Profile
          </Link>
        </div>
      </div>

      <UnverifiedTutorBanner tutor={tutor} variant="tutor" />
      <AccountBannedBanner user={profile} variant="tutor" />
      <TutorSuspendedBanner tutor={tutor} variant="tutor" />

      {!reminderLoading && reminderSession && (
        <SessionReminderBanner
          appointment={reminderSession}
          appointmentsPath="/tutor/appointments"
          viewerRole="tutor"
        />
      )}

      {!nudgeLoading && nudgeAppointment && (
        <div style={{ marginBottom: 16 }}>
          <DoorBalanceNudgeBanner appointment={nudgeAppointment} />
        </div>
      )}

      {tutor && (
        <div className="glass-card" style={{ padding: '14px 18px', marginBottom: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>Account status</span>
          <VerificationStatusBadge status={tutor.verificationStatus} verified={tutor.verified} variant="tutor" />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { value: upcomingCount, label: 'Upcoming Sessions', icon: 'ph:calendar-check-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
          { value: pendingRequests, label: 'Pending Requests', icon: 'ph:bell-ringing-fill', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
          { value: assignmentsToGrade, label: 'To Grade', icon: 'ph:notebook-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.1)' },
          { value: unreadMessages, label: 'Unread Messages', icon: 'ph:chat-circle-dots-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
        ].map((stat) => (
          <div key={stat.label} className="glass-card stat-card">
            <div className="stat-icon" style={{ background: stat.bg }}>
              <Icon icon={stat.icon} style={{ color: stat.color, fontSize: 22 }} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: 11, marginTop: 2, color: 'var(--text-muted)' }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 28 }}>
        {[
          { to: '/tutor/profile', title: 'My Profile', desc: 'Update subjects, rate, bio, and availability', icon: 'ph:user-circle', accent: '#06b6d4', iconBg: 'linear-gradient(135deg, rgba(6,182,212,0.15), rgba(6,182,212,0.05))', disabled: false },
          { to: '/tutor/verification', title: 'Get Verified', desc: verified ? 'You are live and can receive bookings' : 'Submit credentials to go live on TutorHire', icon: 'ph:seal-check', accent: '#8b5cf6', iconBg: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(139,92,246,0.05))', disabled: false },
          { to: '/tutor/appointments', title: 'Appointments', desc: verified ? 'Confirm requests and manage your schedule' : 'Locked until you go live', icon: 'ph:calendar-dots', accent: '#10b981', iconBg: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05))', disabled: !verified },
          { to: '/tutor/assignments', title: 'Assignments', desc: verified ? 'Create and grade student work' : 'Locked until you go live', icon: 'ph:notebook', accent: '#f43f5e', iconBg: 'linear-gradient(135deg, rgba(244,63,94,0.15), rgba(244,63,94,0.05))', disabled: !verified },
        ].map((card) =>
          card.disabled ? (
            <div key={card.to} className="glass-card action-card" style={{ opacity: 0.65, cursor: 'not-allowed', '--accent': card.accent } as CSSProperties}>
              <div className="action-icon" style={{ background: card.iconBg }}>
                <Icon icon={card.icon} style={{ color: card.accent, fontSize: 22 }} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>{card.title}</div>
              <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-muted)' }}>{card.desc}</div>
            </div>
          ) : (
            <Link key={card.to} to={card.to} className="glass-card action-card" style={{ '--accent': card.accent } as CSSProperties}>
              <div className="action-icon" style={{ background: card.iconBg }}>
                <Icon icon={card.icon} style={{ color: card.accent, fontSize: 22 }} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>{card.title}</div>
              <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-muted)' }}>{card.desc}</div>
            </Link>
          ),
        )}
      </div>

      <div className="tutor-dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '1fr minmax(280px, 380px)', gap: 18 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="glass-card" style={{ padding: '20px 20px 12px' }}>
            <div className="section-header">
              <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon icon="ph:calendar-check" style={{ color: '#06b6d4', fontSize: 16 }} />
                Upcoming Sessions
              </div>
              <Link to="/tutor/appointments" className="section-link">View All →</Link>
            </div>
            {upcomingSessions.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 16px 16px' }}>No upcoming sessions yet.</p>
            ) : (
              upcomingSessions.map((appt) => {
                const avatar = getAvatarStyle(appt.studentName)
                const canJoin = supportsVideoSession(appt) && isSessionJoinWindow(appt.scheduledAt, appt.durationMinutes)
                return (
                  <div key={appt.id} className="appt-row">
                    <div className="appt-avatar" style={{ background: avatar.background, color: avatar.color }}>
                      {getInitials(appt.studentName)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{appt.subject}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                        with {appt.studentName} · {formatSessionWhen(appt.scheduledAt)} · {formatDuration(appt.durationMinutes)}
                      </div>
                    </div>
                    {canJoin ? (
                      <Link to={`/session/${appt.id}?from=${encodeURIComponent('/tutor/appointments')}`} className="btn-primary" style={{ padding: '7px 14px', fontSize: 11, borderRadius: 8 }}>
                        <Icon icon="ph:video-camera-fill" width={12} /> Join
                      </Link>
                    ) : (
                      <Link to="/tutor/appointments" className="btn-ghost" style={{ padding: '7px 12px', fontSize: 11 }}>Details</Link>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {pendingBookingRequests.length > 0 && (
            <div className="glass-card" style={{ padding: 20 }}>
              <div className="section-header">
                <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon icon="ph:bell-ringing" style={{ color: '#f59e0b', fontSize: 16 }} />
                  Booking Requests
                </div>
                <Link to="/tutor/appointments" className="section-link">Review All →</Link>
              </div>
              {pendingBookingRequests.map((appt) => (
                <div key={appt.id} className="appt-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{appt.subject}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                      {appt.studentName} · {formatSessionWhen(appt.scheduledAt)}
                    </div>
                  </div>
                  <Link to="/tutor/appointments" className="btn-primary" style={{ padding: '7px 12px', fontSize: 11 }}>Review</Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card" style={{ padding: '20px 20px 8px' }}>
          <div className="section-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:chat-circle-dots" style={{ color: '#8b5cf6', fontSize: 16 }} />
              Messages
              {unreadMessages > 0 && (
                <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 400 }}>({unreadMessages} unread)</span>
              )}
            </div>
            <Link to="/messages" className="section-link">View All →</Link>
          </div>
          {messagePreviews.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 16px 16px' }}>No messages yet.</p>
          ) : (
            messagePreviews.map((msg) => {
              const avatar = getAvatarStyle(msg.seed)
              return (
                <Link key={msg.conversationId} to={`/messages/${msg.conversationId}`} className="msg-row">
                  <div className="msg-avatar" style={{ background: avatar.background, color: avatar.color }}>
                    {getInitials(msg.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{msg.name}</span>
                      <span style={{ fontSize: 10, color: 'var(--text-ghost)' }}>{formatMessageTime(msg.time)}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {msg.preview}
                    </div>
                  </div>
                  {msg.unread > 0 && (
                    <div style={{ width: 18, height: 18, background: '#06b6d4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600, color: '#000' }}>
                      {msg.unread}
                    </div>
                  )}
                </Link>
              )
            })
          )}
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <AnnouncementsPanel role="tutor" />
      </div>
    </>
  )
}
