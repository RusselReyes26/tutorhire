import { type CSSProperties } from 'react'
import { AnnouncementsPanel } from '@/components/AnnouncementsPanel'
import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { SessionReminderBanner } from '@/components/SessionReminderBanner'
import { EmptyState } from '@/components/ui/Card'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useParentShell } from '@/context/ParentShellContext'
import { AccountBannedBanner } from '@/components/AccountBannedBanner'
import { ParentSuspendedBanner } from '@/components/ParentSuspendedBanner'
import { useAuth } from '@/context/AuthContext'
import { useNextSessionReminder } from '@/hooks/useNextSessionReminder'
import {
  formatHeaderDate,
  getAvatarStyle,
  getGreeting,
  getInitials,
} from '@/utils/studentUi'

export function ParentDashboard() {
  const {
    loading,
    children,
    appointments,
    assignments,
    upcomingCount,
    pendingAssignments,
    unreadMessages,
  } = useParentShell()
  const { profile } = useAuth()
  const { session, loading: sessionLoading } = useNextSessionReminder()

  const summaries = children.map((student) => ({
    student,
    upcomingAppointments: appointments.filter(
      (a) =>
        a.studentId === student.uid &&
        (a.status === 'pending' || a.status === 'confirmed') &&
        new Date(a.scheduledAt).getTime() > Date.now(),
    ).length,
    pendingAssignments: assignments.filter(
      (a) => a.studentId === student.uid && a.status === 'assigned',
    ).length,
  }))

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading family dashboard..." size="sm" variant="parent" />
      </div>
    )
  }

  return (
    <>
      <AccountBannedBanner user={profile} variant="parent" />
      <ParentSuspendedBanner user={profile} variant="parent" />
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{getGreeting()}</span>
              <span style={{ color: 'var(--text-ghost)' }}>·</span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-faint)' }}>
                {formatHeaderDate()}
              </span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.2 }}>
              Family dashboard
            </h1>
            <p style={{ fontSize: 13, marginTop: 6, color: 'var(--text-faint)' }}>
              {children.length > 0 ? (
                <>
                  Monitoring{' '}
                  <span style={{ color: '#06b6d4', fontWeight: 500 }}>
                    {children.length} linked child{children.length === 1 ? '' : 'ren'}
                  </span>
                  .
                </>
              ) : (
                'Link your children to book tutors and track their progress.'
              )}
            </p>
          </div>
          <Link to="/parent/children" className="btn-primary">
            <Icon icon="ph:users-three" width={14} />
            Manage Children
          </Link>
        </div>
      </div>

      {!sessionLoading && session && (
        <div style={{ marginBottom: 24 }}>
          <SessionReminderBanner
            appointment={session}
            appointmentsPath="/parent/appointments"
            viewerRole="parent"
          />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { value: children.length, label: 'Linked Children', icon: 'ph:users-three-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
          { value: upcomingCount, label: 'Upcoming Sessions', icon: 'ph:calendar-check-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
          { value: pendingAssignments, label: 'Pending Work', icon: 'ph:notebook-fill', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
          { value: unreadMessages, label: 'Unread Messages', icon: 'ph:chat-circle-dots-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.1)' },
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

      <div className="section-header" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }}>Quick actions</h2>
      </div>

      <div className="parent-dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 28 }}>
        {[
          { to: '/parent/children', label: 'My Children', desc: 'Link and manage student accounts', icon: 'ph:users-three', accent: '#06b6d4' },
          { to: '/tutors', label: 'Find Tutors', desc: 'Book sessions for your child', icon: 'ph:magnifying-glass', accent: '#8b5cf6' },
          { to: '/parent/appointments', label: 'Appointments', desc: `${upcomingCount} upcoming session${upcomingCount === 1 ? '' : 's'}`, icon: 'ph:calendar-dots', accent: '#10b981' },
          { to: '/parent/assignments', label: 'Assignments', desc: `${pendingAssignments} pending item${pendingAssignments === 1 ? '' : 's'}`, icon: 'ph:notebook', accent: '#f59e0b' },
        ].map((card) => (
          <Link key={card.to} to={card.to} className="glass-card action-card" style={{ '--accent': card.accent } as CSSProperties}>
            <div className="action-card-icon">
              <Icon icon={card.icon} width={20} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{card.label}</div>
              <div style={{ fontSize: 11, marginTop: 4, color: 'var(--text-muted)' }}>{card.desc}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="section-header" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }}>Children overview</h2>
      </div>

      {summaries.length === 0 && (
        <EmptyState
          title="No students linked yet"
          description="Link your child's account to book sessions and track their work."
          actionLabel="Link your first student"
          actionTo="/parent/children"
          variant="parent"
        />
      )}

      {summaries.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginBottom: 24 }}>
          {summaries.map(({ student, upcomingAppointments, pendingAssignments: pending }) => {
            const avatar = getAvatarStyle(student.displayName)
            return (
              <div key={student.uid} className="glass-card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: avatar.background,
                      color: avatar.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    {getInitials(student.displayName)}
                  </div>
                  <div>
                    <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{student.displayName}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{student.email}</p>
                  </div>
                </div>
                <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                  <div>
                    <dt style={{ color: 'var(--text-muted)' }}>Upcoming sessions</dt>
                    <dd style={{ marginTop: 4, fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {upcomingAppointments}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ color: 'var(--text-muted)' }}>Pending work</dt>
                    <dd style={{ marginTop: 4, fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {pending}
                    </dd>
                  </div>
                </dl>
              </div>
            )
          })}
        </div>
      )}

      <Link to="/messages" className="parent-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <Icon icon="ph:chat-circle-dots" width={16} />
        Open messages
      </Link>

      <div style={{ marginTop: 24 }}>
        <AnnouncementsPanel role="parent" />
      </div>
    </>
  )
}
