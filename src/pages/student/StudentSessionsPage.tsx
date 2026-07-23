import { Icon } from '@iconify/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SessionCard } from '@/components/sessions/SessionCard'
import { SessionDetailModal } from '@/components/sessions/SessionDetailModal'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { updateAppointmentStatus } from '@/services/appointments'
import type { Appointment } from '@/types/appointment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  appointmentToSession,
  buildSessionStats,
  filterSessions,
  getElapsedLabel,
  getSessionTabCounts,
  getUniqueSubjects,
  sortSessions,
  type SessionItem,
  type SessionTab,
} from '@/utils/sessionDisplay'
import '@/styles/sessions.css'

const TABS: { id: SessionTab; label: string; icon: string; iconColor?: string }[] = [
  { id: 'all', label: 'All', icon: 'ph:layers' },
  { id: 'live', label: 'Live', icon: 'ph:broadcast-fill', iconColor: '#10b981' },
  { id: 'upcoming', label: 'Upcoming', icon: 'ph:calendar' },
  { id: 'past', label: 'Past', icon: 'ph:clock-countdown' },
]

export function StudentSessionsPage() {
  const { profile } = useAuth()
  const { appointments: shellAppointments, loading: shellLoading, showToast } = useStudentShell()
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [tab, setTab] = useState<SessionTab>('all')
  const [search, setSearch] = useState('')
  const [subject, setSubject] = useState('')
  const [mode, setMode] = useState('')
  const [status, setStatus] = useState('')
  const [detailSession, setDetailSession] = useState<SessionItem | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setAppointments(shellAppointments)
  }, [shellAppointments])

  const sessions = useMemo(
    () => sortSessions(appointments.map(appointmentToSession)),
    [appointments, tick],
  )

  const filtered = useMemo(
    () => filterSessions(sessions, { tab, search, subject, mode, status }),
    [sessions, tab, search, subject, mode, status],
  )

  const tabCounts = useMemo(() => getSessionTabCounts(sessions), [sessions])
  const stats = useMemo(() => buildSessionStats(sessions), [sessions])
  const subjects = useMemo(() => getUniqueSubjects(sessions), [sessions])

  const hasLive = sessions.some((s) => s.status === 'live')

  useEffect(() => {
    if (!hasLive) return
    const interval = window.setInterval(() => setTick((n) => n + 1), 10_000)
    return () => window.clearInterval(interval)
  }, [hasLive])

  const getElapsed = useCallback((session: SessionItem) => {
    if (!session.startedAt) return ''
    return getElapsedLabel(session.startedAt)
  }, [tick])

  const handleCancel = useCallback(
    async (session: SessionItem) => {
      try {
        await updateAppointmentStatus(session.id, 'cancelled')
        setAppointments((prev) =>
          prev.map((a) => (a.id === session.id ? { ...a, status: 'cancelled' } : a)),
        )
        showToast(`Session on ${session.date} cancelled.`, 'ph:x-circle')
      } catch (err) {
        showToast(getFirebaseErrorMessage(err), 'ph:warning')
      }
    },
    [showToast],
  )

  // Keep detail modal in sync when Firestore snapshot refreshes refund fields.
  useEffect(() => {
    if (!detailSession) return
    const refreshed = appointments.find((a) => a.id === detailSession.id)
    if (!refreshed) return
    setDetailSession(appointmentToSession(refreshed))
  }, [appointments, detailSession?.id])

  if (!profile) return null

  const loading = shellLoading && appointments.length === 0

  return (
    <>
      <div className="sess-page-header">
        <div className="sess-page-breadcrumb">
          <Link to="/student" className="sess-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="sess-page-breadcrumb-active">Sessions</span>
        </div>
        <div className="sess-page-header-row">
          <div>
            <h1 className="sess-page-title">Sessions</h1>
            <p className="sess-page-subtitle">Your video tutoring sessions and call history</p>
          </div>
          <Link to="/tutors" className="btn-primary">
            <Icon icon="ph:calendar-plus" width={14} />
            New Session
          </Link>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading sessions...</p>
      ) : (
        <>
          <div className="sess-stats-row">
            <div className="glass-card sess-stat-card">
              <div className="sess-stat-icon" style={{ background: 'rgba(16,185,129,.1)' }}>
                <Icon icon="ph:video-camera-fill" style={{ color: '#10b981', fontSize: 20 }} />
              </div>
              <div>
                <div className="sess-stat-value">{stats.totalSessions}</div>
                <div className="sess-stat-label">Total Sessions</div>
              </div>
            </div>
            <div className="glass-card sess-stat-card">
              <div className="sess-stat-icon" style={{ background: 'rgba(139,92,246,.1)' }}>
                <Icon icon="ph:clock-fill" style={{ color: '#8b5cf6', fontSize: 20 }} />
              </div>
              <div>
                <div className="sess-stat-value">
                  {stats.totalHrs}
                  <span className="sess-stat-suffix">hrs</span>
                </div>
                <div className="sess-stat-label">Total Time</div>
              </div>
            </div>
            <div className="glass-card sess-stat-card">
              <div className="sess-stat-icon" style={{ background: 'rgba(6,182,212,.1)' }}>
                <Icon icon="ph:timer-fill" style={{ color: '#06b6d4', fontSize: 20 }} />
              </div>
              <div>
                <div className="sess-stat-value">
                  {stats.avgDurationMin}
                  <span className="sess-stat-suffix">min</span>
                </div>
                <div className="sess-stat-label">Avg. Duration</div>
              </div>
            </div>
            <div className="glass-card sess-stat-card">
              <div className="sess-stat-icon" style={{ background: 'rgba(245,158,11,.1)' }}>
                <Icon icon="ph:check-circle-fill" style={{ color: '#f59e0b', fontSize: 20 }} />
              </div>
              <div>
                <div className="sess-stat-value">
                  {stats.attendanceRate !== null ? (
                    <>
                      {stats.attendanceRate}
                      <span className="sess-stat-suffix">%</span>
                    </>
                  ) : (
                    '—'
                  )}
                </div>
                <div className="sess-stat-label">Attendance Rate</div>
              </div>
            </div>
          </div>

          <div className="glass-card sess-filters-card">
            <div className="sess-filter-row">
              <div>
                <label className="sess-filter-label" htmlFor="sess-filter-search">
                  Search
                </label>
                <div className="sess-filter-search-wrap">
                  <Icon icon="ph:magnifying-glass" width={15} className="sess-filter-search-icon" />
                  <input
                    id="sess-filter-search"
                    type="text"
                    className="sess-filter-input with-icon"
                    placeholder="Subject, tutor, or date..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="sess-filter-label" htmlFor="sess-filter-subject">
                  Subject
                </label>
                <select
                  id="sess-filter-subject"
                  className="sess-filter-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  <option value="">All Subjects</option>
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="sess-filter-label" htmlFor="sess-filter-mode">
                  Mode
                </label>
                <select
                  id="sess-filter-mode"
                  className="sess-filter-input"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  <option value="">Any Mode</option>
                  <option value="Online">Online</option>
                  <option value="Face-to-Face">Face-to-Face</option>
                </select>
              </div>
              <div>
                <label className="sess-filter-label" htmlFor="sess-filter-status">
                  Status
                </label>
                <select
                  id="sess-filter-status"
                  className="sess-filter-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="live">Live Now</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                  <option value="missed">Missed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="declined">Declined</option>
                </select>
              </div>
            </div>
          </div>

          <div className="sess-tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`sess-tab-btn${tab === t.id ? ' active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <Icon
                  icon={t.icon}
                  width={15}
                  style={t.iconColor ? { color: t.iconColor } : undefined}
                />
                {t.label}
                <span className="sess-tab-count">{tabCounts[t.id]}</span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="sess-empty">
              <Icon icon="ph:video-camera-slash" width={48} style={{ color: 'var(--text-ghost)' }} />
              <div className="sess-empty-title">No sessions found</div>
              <div className="sess-empty-desc">
                Try adjusting your filters or book a new session.
              </div>
            </div>
          ) : (
            <div className="sess-grid">
              {filtered.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  elapsed={session.status === 'live' ? getElapsed(session) : undefined}
                  actorId={profile.uid}
                  role="student"
                  onViewDetail={setDetailSession}
                  onCancel={handleCancel}
                  onReschedule={() => navigate('/student/appointments')}
                  onRefundUpdated={() => {
                    /* shell appointments snapshot refreshes automatically */
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      <SessionDetailModal
        session={detailSession}
        open={detailSession !== null}
        elapsed={detailSession?.status === 'live' ? getElapsed(detailSession) : undefined}
        actorId={profile.uid}
        role="student"
        onClose={() => setDetailSession(null)}
        onRefundUpdated={() => {
          /* shell appointments snapshot refreshes automatically */
        }}
      />
    </>
  )
}
