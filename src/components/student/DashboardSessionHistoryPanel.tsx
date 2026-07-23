import { Icon } from '@iconify/react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import { useStudentShell } from '@/context/StudentShellContext'
import type { Appointment } from '@/types/appointment'
import { tutorPublicProfilePath } from '@/utils/profilePaths'
import { formatDuration, formatSessionWhen, getAvatarStyle, getInitials } from '@/utils/studentUi'

function isPastSession(appointment: Appointment): boolean {
  const ended =
    new Date(appointment.scheduledAt).getTime() +
    appointment.durationMinutes * 60_000
  return ended < Date.now() && appointment.status !== 'cancelled'
}

export function DashboardSessionHistoryPanel() {
  const { appointments } = useStudentShell()

  const pastSessions = useMemo(() => {
    const fromFirebase = appointments
      .filter(isPastSession)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
      .slice(0, 3)
      .map((appt) => ({
        id: appt.id,
        subject: appt.subject,
        tutorId: appt.tutorId,
        tutorName: appt.tutorName,
        when: formatSessionWhen(appt.scheduledAt),
        duration: formatDuration(appt.durationMinutes),
        mode: appt.mode === 'home' ? ('home' as const) : ('online' as const),
        outcome:
          appt.status === 'completed'
            ? 'Session completed'
            : appt.status === 'confirmed'
              ? 'Attended'
              : 'Session ended',
      }))

    return fromFirebase
  }, [appointments])

  return (
    <div className="glass-card" style={{ padding: 20 }}>
      <div className="section-header">
        <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon icon="ph:clock-counter-clockwise" style={{ color: '#f59e0b', fontSize: 16 }} />
          Session History
        </div>
        <Link to="/student/sessions" className="section-link">
          View All →
        </Link>
      </div>

      {pastSessions.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No past sessions yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {pastSessions.map((session) => {
            const avatar = getAvatarStyle(session.tutorName)
            const isOnline = session.mode === 'online'
            return (
              <div key={session.id} className="dash-history-item">
                <div className="dash-history-avatar" style={{ background: avatar.background, color: avatar.color }}>
                  {getInitials(session.tutorName)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {session.subject}
                    </span>
                    <span
                      className="tag"
                      style={{
                        background: isOnline ? 'var(--tag-online-bg)' : 'var(--tag-offline-bg)',
                        color: isOnline ? '#06b6d4' : '#f59e0b',
                      }}
                    >
                      <Icon icon={isOnline ? 'ph:video-camera' : 'ph:map-pin'} width={10} />
                      {isOnline ? 'Online' : 'Face-to-Face'}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                    with{' '}
                    <ProfileNameLink to={tutorPublicProfilePath(session.tutorId)}>
                      {session.tutorName}
                    </ProfileNameLink>{' '}
                    · {session.when} · {session.duration}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {session.outcome}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Link
        to="/student/appointments"
        className="btn-ghost"
        style={{ marginTop: 14, width: '100%', justifyContent: 'center', display: 'inline-flex' }}
      >
        <Icon icon="ph:calendar-dots" width={14} />
        Open Appointments
      </Link>
    </div>
  )
}
