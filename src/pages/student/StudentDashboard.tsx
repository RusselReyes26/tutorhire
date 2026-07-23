import { AnnouncementsPanel } from '@/components/AnnouncementsPanel'
import { DashboardSessionHistoryPanel } from '@/components/student/DashboardSessionHistoryPanel'
import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { SessionReminderBanner } from '@/components/SessionReminderBanner'
import { useNextSessionReminder } from '@/hooks/useNextSessionReminder'
import { listRatingsByRater } from '@/services/ratings'
import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import { STATUS_LABELS as APPOINTMENT_STATUS_LABELS } from '@/utils/scheduling'
import { buildStudentProgress } from '@/utils/progressData'
import {
  formatDueTag,
  formatDuration,
  formatHeaderDate,
  formatSessionWhen,
  getAvatarStyle,
  getGreeting,
  getInitials,
} from '@/utils/studentUi'
import { isSessionJoinWindow, supportsVideoSession } from '@/utils/sessionVideo'
import { AccountBannedBanner } from '@/components/AccountBannedBanner'
import { StudentSuspendedBanner } from '@/components/StudentSuspendedBanner'

function isPastCompleted(appointment: Appointment): boolean {
  return appointment.status === 'completed'
}

function isUpcoming(appointment: Appointment): boolean {
  return (
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    new Date(appointment.scheduledAt).getTime() > Date.now()
  )
}

const ASSIGNMENT_STATUS_LABELS: Record<Assignment['status'], string> = {
  assigned: 'Assigned',
  returned: 'Returned',
  submitted: 'Submitted',
  graded: 'Graded',
}

type CalendarDayEvents = {
  sessions: Appointment[]
  assignments: Assignment[]
}

function dateKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function dateKeyFromIso(iso: string): string {
  return dateKeyFromDate(new Date(iso))
}

function formatTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatSelectedDayLabel(year: number, month: number, day: number): string {
  return new Date(year, month, day).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function buildEventsByDate(
  appointments: Appointment[],
  assignments: Assignment[],
): Map<string, CalendarDayEvents> {
  const map = new Map<string, CalendarDayEvents>()

  const ensure = (key: string): CalendarDayEvents => {
    const existing = map.get(key)
    if (existing) return existing
    const created: CalendarDayEvents = { sessions: [], assignments: [] }
    map.set(key, created)
    return created
  }

  for (const appt of appointments) {
    ensure(dateKeyFromIso(appt.scheduledAt)).sessions.push(appt)
  }
  for (const assignment of assignments) {
    ensure(dateKeyFromIso(assignment.dueDate)).assignments.push(assignment)
  }

  return map
}

function MiniCalendar({
  appointments,
  assignments,
}: {
  appointments: Appointment[]
  assignments: Assignment[]
}) {
  const [calDate, setCalDate] = useState(() => new Date())
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const eventsByDate = useMemo(
    () => buildEventsByDate(appointments, assignments),
    [appointments, assignments],
  )

  const { label, cells } = useMemo(() => {
    const year = calDate.getFullYear()
    const month = calDate.getMonth()
    const today = new Date()
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ]
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const daysInPrev = new Date(year, month, 0).getDate()
    const result: {
      day: number
      className: string
      dateKey: string | null
      clickable: boolean
    }[] = []

    for (let i = firstDay - 1; i >= 0; i--) {
      result.push({ day: daysInPrev - i, className: 'cal-day inactive', dateKey: null, clickable: false })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${month}-${d}`
      const hasEvent = eventsByDate.has(key)
      const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear()
      const isSelected = selectedKey === key
      let className = 'cal-day'
      if (isToday) className += ' today'
      if (hasEvent) className += ' has-event'
      else className += ' no-event'
      if (isSelected) className += ' selected'
      result.push({ day: d, className, dateKey: key, clickable: hasEvent })
    }
    const totalCells = firstDay + daysInMonth
    const remaining = (7 - (totalCells % 7)) % 7
    for (let d = 1; d <= remaining; d++) {
      result.push({ day: d, className: 'cal-day inactive', dateKey: null, clickable: false })
    }

    return { label: `${monthNames[month]} ${year}`, cells: result }
  }, [calDate, eventsByDate, selectedKey])

  const selectedEvents = selectedKey ? eventsByDate.get(selectedKey) : null
  const selectedDayParts = selectedKey?.split('-').map(Number)

  const closeDayModal = () => setSelectedKey(null)

  useEffect(() => {
    if (!selectedKey) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDayModal()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedKey])

  const handleMonthChange = (delta: number) => {
    setCalDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1))
    setSelectedKey(null)
  }

  return (
    <div className="glass-card" style={{ padding: 20 }}>
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon icon="ph:calendar" style={{ color: '#8b5cf6', fontSize: 16 }} />
          {label}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="student-topbar-btn"
            style={{ width: 28, height: 28 }}
            onClick={() => handleMonthChange(-1)}
            aria-label="Previous month"
          >
            <Icon icon="ph:caret-left" width={12} />
          </button>
          <button
            type="button"
            className="student-topbar-btn"
            style={{ width: 28, height: 28 }}
            onClick={() => handleMonthChange(1)}
            aria-label="Next month"
          >
            <Icon icon="ph:caret-right" width={12} />
          </button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center', marginBottom: 6 }}>
        {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
          <div key={d} style={{ fontSize: 10, fontWeight: 600, padding: '4px 0', color: 'var(--text-ghost)' }}>
            {d}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, justifyItems: 'center' }}>
        {cells.map((cell, i) =>
          cell.clickable ? (
            <button
              key={`${cell.dateKey}-${i}`}
              type="button"
              className={cell.className}
              aria-label={`${cell.day}, view events`}
              aria-pressed={cell.className.includes('selected')}
              onClick={() => setSelectedKey(cell.dateKey)}
            >
              {cell.day}
            </button>
          ) : (
            <span key={`${cell.className}-${cell.day}-${i}`} className={cell.className} aria-hidden={cell.className.includes('inactive')}>
              {cell.day}
            </span>
          ),
        )}
      </div>

      {selectedEvents && selectedDayParts && (
        <div className="assign-modal-backdrop open" role="presentation" onClick={closeDayModal}>
          <div
            className="assign-modal-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cal-day-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cal-day-modal-header">
              <h2 id="cal-day-modal-title" className="cal-day-detail-header">
                {formatSelectedDayLabel(selectedDayParts[0], selectedDayParts[1], selectedDayParts[2])}
              </h2>
              <button type="button" className="assign-modal-close" onClick={closeDayModal} aria-label="Close">
                <Icon icon="ph:x" width={20} />
              </button>
            </div>
            <div className="cal-day-detail-list">
            {[...selectedEvents.sessions]
              .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
              .map((appt) => {
                const canJoin =
                  supportsVideoSession(appt) && isSessionJoinWindow(appt.scheduledAt, appt.durationMinutes)
                return (
                  <div key={`session-${appt.id}`} className="cal-day-item">
                    <div className="cal-day-item-icon" style={{ background: 'rgba(139,92,246,0.12)', color: '#8b5cf6' }}>
                      <Icon icon="ph:video-camera" width={14} />
                    </div>
                    <div className="cal-day-item-body">
                      <div className="cal-day-item-title">{appt.subject}</div>
                      <div className="cal-day-item-meta">
                        <span>{appt.tutorName}</span>
                        <span className="cal-day-item-dot">·</span>
                        <span>{formatTimeOnly(appt.scheduledAt)}</span>
                        <span className="cal-day-item-dot">·</span>
                        <span>{formatDuration(appt.durationMinutes)}</span>
                      </div>
                      <span className="tag cal-day-item-status">{APPOINTMENT_STATUS_LABELS[appt.status]}</span>
                    </div>
                    {canJoin ? (
                      <Link
                        to={`/session/${appt.id}?from=${encodeURIComponent('/student')}`}
                        className="btn-primary cal-day-item-link"
                      >
                        Join
                      </Link>
                    ) : (
                      <Link to="/student/appointments" className="btn-ghost cal-day-item-link">
                        View
                      </Link>
                    )}
                  </div>
                )
              })}
            {[...selectedEvents.assignments]
              .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
              .map((assignment) => (
                <div key={`assignment-${assignment.id}`} className="cal-day-item">
                  <div className="cal-day-item-icon" style={{ background: 'rgba(244,63,94,0.12)', color: '#f43f5e' }}>
                    <Icon icon="ph:notebook" width={14} />
                  </div>
                  <div className="cal-day-item-body">
                    <div className="cal-day-item-title">{assignment.title}</div>
                    <div className="cal-day-item-meta">
                      <span>{assignment.tutorName}</span>
                      <span className="cal-day-item-dot">·</span>
                      <span>{assignment.subject}</span>
                      <span className="cal-day-item-dot">·</span>
                      <span>Due {formatTimeOnly(assignment.dueDate)}</span>
                    </div>
                    <span className="tag cal-day-item-status">{ASSIGNMENT_STATUS_LABELS[assignment.status]}</span>
                  </div>
                  <Link to={`/student/assignments/${assignment.id}`} className="btn-ghost cal-day-item-link">
                    View
                  </Link>
                </div>
              ))}
          </div>
        </div>
      </div>
      )}
    </div>
  )
}

export function StudentDashboard() {
  const { profile } = useAuth()
  const { session: reminderSession, loading: reminderLoading } = useNextSessionReminder()
  const {
    loading,
    upcomingCount,
    upcomingThisWeek,
    pendingAssignments,
    unreadMessages,
    appointments,
    assignments,
  } = useStudentShell()
  const [givenRatings, setGivenRatings] = useState<number[]>([])

  useEffect(() => {
    if (!profile) return
    listRatingsByRater(profile.uid)
      .then((ratings) => setGivenRatings(ratings.map((r) => r.rating)))
      .catch(() => setGivenRatings([]))
  }, [profile])

  const progress = useMemo(
    () => buildStudentProgress(appointments, assignments, givenRatings),
    [appointments, assignments, givenRatings],
  )

  const recentActivity = useMemo(() => {
    const items: { icon: string; color: string; bg: string; text: string; time: string }[] = []

    for (const appt of appointments.filter(isPastCompleted).slice(0, 2)) {
      items.push({
        icon: 'ph:video-camera-fill',
        color: '#8b5cf6',
        bg: 'rgba(139,92,246,0.1)',
        text: `Completed ${appt.subject} session with ${appt.tutorName}`,
        time: formatSessionWhen(appt.scheduledAt),
      })
    }

    for (const assignment of assignments.filter((a) => a.status === 'graded').slice(0, 2)) {
      items.push({
        icon: 'ph:check-circle-fill',
        color: '#10b981',
        bg: 'rgba(16,185,129,0.1)',
        text: `Graded: ${assignment.title} (${assignment.subject})`,
        time: formatDueTag(assignment.dueDate).label,
      })
    }

    return items.slice(0, 3)
  }, [appointments, assignments])

  const upcomingSessions = useMemo(
    () =>
      appointments
        .filter(isUpcoming)
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
        .slice(0, 3),
    [appointments],
  )

  const pendingList = useMemo(
    () =>
      assignments
        .filter((a) => a.status === 'assigned')
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
        .slice(0, 3),
    [assignments],
  )

  const displayName = profile?.displayName ?? 'Student'

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <>
      <AccountBannedBanner user={profile} variant="student" />
      <StudentSuspendedBanner user={profile} variant="student" />
      {/* Welcome */}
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
              Welcome back, <span className="shimmer-text">{displayName}</span>
            </h1>
            <p style={{ fontSize: 13, marginTop: 6, color: 'var(--text-faint)' }}>
              You have{' '}
              <span style={{ color: '#06b6d4', fontWeight: 500 }}>
                {upcomingThisWeek} upcoming session{upcomingThisWeek === 1 ? '' : 's'}
              </span>{' '}
              this week. Keep up the great work!
            </p>
          </div>
          <Link to="/tutors" className="btn-primary">
            <Icon icon="ph:magnifying-glass" width={14} />
            Find a Tutor
          </Link>
        </div>
      </div>

      {!reminderLoading && reminderSession && (
        <SessionReminderBanner
          appointment={reminderSession}
          appointmentsPath="/student/appointments"
          viewerRole="student"
        />
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { value: upcomingCount, label: 'Upcoming Sessions', icon: 'ph:calendar-check-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
          { value: pendingAssignments, label: 'Pending Assignments', icon: 'ph:notebook-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.1)' },
          { value: unreadMessages, label: 'Unread Messages', icon: 'ph:chat-circle-dots-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
          { value: progress.avgRatingGiven !== null ? progress.avgRatingGiven.toFixed(1) : '—', label: 'Avg. Session Rating', icon: 'ph:star-fill', color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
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

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 28 }}>
        {[
          { to: '/tutors', title: 'Find a Tutor', desc: 'Browse verified tutors by subject, location & mode', icon: 'ph:magnifying-glass', accent: '#06b6d4', iconBg: 'linear-gradient(135deg, rgba(6,182,212,0.15), rgba(6,182,212,0.05))' },
          { to: '/student/appointments', title: 'My Appointments', desc: 'View, manage & join your scheduled sessions', icon: 'ph:calendar-dots', accent: '#8b5cf6', iconBg: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(139,92,246,0.05))' },
          { to: '/student/assignments', title: 'Assignments', desc: 'Submit work, track deadlines & view feedback', icon: 'ph:notebook', accent: '#f43f5e', iconBg: 'linear-gradient(135deg, rgba(244,63,94,0.15), rgba(244,63,94,0.05))' },
          { to: '/messages', title: 'Messages', desc: 'Real-time chat with your tutors & parents', icon: 'ph:chat-circle-dots', accent: '#10b981', iconBg: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05))' },
        ].map((card) => (
          <Link key={card.to} to={card.to} className="glass-card action-card" style={{ '--accent': card.accent } as CSSProperties}>
            <div className="action-icon" style={{ background: card.iconBg }}>
              <Icon icon={card.icon} style={{ color: card.accent, fontSize: 22 }} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>{card.title}</div>
            <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-muted)' }}>{card.desc}</div>
          </Link>
        ))}
      </div>

      {/* Main grid */}
      <div className="student-dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '1fr minmax(280px, 380px)', gap: 18, marginBottom: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          {/* Upcoming sessions */}
          <div className="glass-card" style={{ padding: '20px 20px 12px' }}>
            <div className="section-header">
              <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon icon="ph:calendar-check" style={{ color: '#06b6d4', fontSize: 16 }} />
                Upcoming Sessions
              </div>
              <Link to="/student/appointments" className="section-link">View All →</Link>
            </div>

            {upcomingSessions.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 16px 16px' }}>
                No upcoming sessions. Book a tutor to get started.
              </p>
            ) : (
              upcomingSessions.map((appt) => {
                const avatar = getAvatarStyle(appt.tutorName)
                const isOnline = appt.mode === 'online' || appt.mode === 'both'
                const canJoin = supportsVideoSession(appt) && isSessionJoinWindow(appt.scheduledAt, appt.durationMinutes)

                return (
                  <div key={appt.id} className="appt-row">
                    <div className="appt-avatar" style={{ background: avatar.background, color: avatar.color }}>
                      {getInitials(appt.tutorName)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{appt.subject}</span>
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
                      <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-faint)', flexWrap: 'wrap' }}>
                        <span>with {appt.tutorName}</span>
                        <span style={{ color: 'var(--text-ghost)' }}>·</span>
                        <span>{formatSessionWhen(appt.scheduledAt)}</span>
                        <span style={{ color: 'var(--text-ghost)' }}>·</span>
                        <span>{formatDuration(appt.durationMinutes)}</span>
                      </div>
                    </div>
                    {canJoin ? (
                      <Link
                        to={`/session/${appt.id}?from=${encodeURIComponent('/student/appointments')}`}
                        className="btn-primary"
                        style={{ padding: '7px 14px', fontSize: 11, borderRadius: 8 }}
                      >
                        <Icon icon="ph:video-camera-fill" width={12} /> Join
                      </Link>
                    ) : (
                      <Link to="/student/appointments" className="btn-ghost" style={{ padding: '7px 12px', fontSize: 11 }}>
                        Details
                      </Link>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <MiniCalendar appointments={appointments} assignments={assignments} />
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:notebook" style={{ color: '#f43f5e', fontSize: 16 }} />
              Pending Assignments
            </div>
            <Link to="/student/assignments" className="section-link">View All →</Link>
          </div>

          {pendingList.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No pending assignments.</p>
          ) : (
            pendingList.map((item, index) => {
              const due = formatDueTag(item.dueDate)
              const dots = ['dot-math', 'dot-science', 'dot-english']
              return (
                <div key={item.id} className="assign-item">
                  <div style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0 }} className={dots[index % dots.length]} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{item.title}</span>
                      <span className="tag" style={{ background: due.bg, color: due.color }}>
                        {due.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, marginBottom: 8, color: 'var(--text-faint)' }}>
                      {item.tutorName} · {item.subject}
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: item.status === 'assigned' ? '15%' : '60%', background: 'linear-gradient(90deg, #f43f5e, #fb923c)' }} />
                    </div>
                    <div style={{ fontSize: 10, marginTop: 4, color: 'var(--text-faint)' }}>In progress</div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:chart-line-up" style={{ color: '#10b981', fontSize: 16 }} />
              Subject activity
            </div>
            <Link to="/student/progress" className="section-link">
              Full Report →
            </Link>
          </div>

          {progress.subjects.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Complete sessions and assignments to see activity by subject.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
              {progress.subjects.slice(0, 4).map((row) => (
                <div key={row.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: row.color }} />
                      <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>{row.name}</span>
                    </div>
                    <span style={{ fontSize: 11, color: row.color, fontWeight: 500 }} title={row.metricLabel}>
                      {row.pct}%
                    </span>
                  </div>
                  <div className="progress-bar" style={{ height: 6, borderRadius: 3 }}>
                    <div className="progress-fill" style={{ width: `${row.pct}%`, background: row.gradient, borderRadius: 3 }} />
                  </div>
                  <div style={{ fontSize: 10, marginTop: 4, color: 'var(--text-faint)' }}>{row.metricLabel}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12, color: 'var(--text-faint)' }}>
              Recent Activity
            </div>
            {recentActivity.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--text-faint)' }}>No recent activity yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentActivity.map((item) => (
                  <div key={item.text} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                      <Icon icon={item.icon} style={{ color: item.color, fontSize: 14 }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{item.text}</div>
                      <div style={{ fontSize: 10, marginTop: 2, color: 'var(--text-ghost)' }}>{item.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Announcements & session history (UI placeholders) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 18,
          marginBottom: 24,
        }}
      >
        <AnnouncementsPanel role="student" />
        <DashboardSessionHistoryPanel />
      </div>
    </>
  )
}
