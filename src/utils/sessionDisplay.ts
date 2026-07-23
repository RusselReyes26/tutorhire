import type { Appointment } from '@/types/appointment'
import { getSessionLocationLabel } from '@/utils/appointmentDisplay'
import { getInitials } from '@/utils/studentUi'
import { isSessionJoinWindow, supportsVideoSession } from '@/utils/sessionVideo'

export type SessionDisplayStatus =
  | 'live'
  | 'upcoming'
  | 'completed'
  | 'missed'
  | 'cancelled'
  | 'declined'
export type SessionTab = 'all' | 'live' | 'upcoming' | 'past'
export type SessionModeLabel = 'Online' | 'Face-to-Face'

export interface SessionSubjectMeta {
  color: string
  gradient: string
}

export interface SessionItem {
  id: string
  appointment: Appointment
  subject: string
  tutor: string
  tutorInit: string
  date: string
  time: string
  duration: number
  mode: SessionModeLabel
  status: SessionDisplayStatus
  location: string
  notes: string
  startedAt: string | null
  canJoin: boolean
}

export interface SessionStats {
  totalSessions: number
  totalHrs: number
  avgDurationMin: number
  attendanceRate: number | null
}

const SUBJECT_META: Record<string, SessionSubjectMeta> = {
  Mathematics: {
    color: '#f43f5e',
    gradient: 'linear-gradient(135deg,rgba(244,63,94,.15),rgba(251,146,60,.1))',
  },
  Science: {
    color: '#10b981',
    gradient: 'linear-gradient(135deg,rgba(16,185,129,.15),rgba(6,182,212,.1))',
  },
  English: {
    color: '#8b5cf6',
    gradient: 'linear-gradient(135deg,rgba(139,92,246,.15),rgba(236,72,153,.1))',
  },
  Filipino: {
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg,rgba(245,158,11,.15),rgba(244,63,94,.1))',
  },
  Physics: {
    color: '#06b6d4',
    gradient: 'linear-gradient(135deg,rgba(6,182,212,.15),rgba(59,130,246,.1))',
  },
}

const DEFAULT_META: SessionSubjectMeta = {
  color: '#71717a',
  gradient: 'linear-gradient(135deg,rgba(113,113,122,.15),rgba(161,161,170,.1))',
}

export function getSessionSubjectMeta(subject: string): SessionSubjectMeta {
  return SUBJECT_META[subject] ?? DEFAULT_META
}

export function formatSessionDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatSessionTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function toModeLabel(mode: Appointment['mode']): SessionModeLabel {
  return mode === 'home' ? 'Face-to-Face' : 'Online'
}

function sessionEndMs(appt: Appointment): number {
  return new Date(appt.scheduledAt).getTime() + appt.durationMinutes * 60 * 1000
}

export function getSessionDisplayStatus(appt: Appointment): SessionDisplayStatus {
  if (appt.status === 'declined') return 'declined'
  if (appt.status === 'cancelled') return 'cancelled'
  if (appt.status === 'completed') return 'completed'

  const canBeLive =
    supportsVideoSession(appt) &&
    isSessionJoinWindow(appt.scheduledAt, appt.durationMinutes)
  if (canBeLive) return 'live'

  const pastEnd = Date.now() > sessionEndMs(appt) + 15 * 60 * 1000
  if ((appt.status === 'confirmed' || appt.status === 'pending') && pastEnd) {
    return 'missed'
  }

  if (appt.status === 'pending' || appt.status === 'confirmed') return 'upcoming'

  return 'completed'
}

export function appointmentToSession(appt: Appointment): SessionItem {
  const status = getSessionDisplayStatus(appt)
  const mode = toModeLabel(appt.mode)
  const location = getSessionLocationLabel(appt) ?? (mode === 'Online' ? 'Online session' : 'In person')

  return {
    id: appt.id,
    appointment: appt,
    subject: appt.subject,
    tutor: appt.tutorName,
    tutorInit: getInitials(appt.tutorName),
    date: formatSessionDate(appt.scheduledAt),
    time: formatSessionTime(appt.scheduledAt),
    duration: appt.durationMinutes,
    mode,
    status,
    location,
    notes: appt.notes?.trim() || '',
    startedAt: status === 'live' ? appt.scheduledAt : null,
    canJoin: status === 'live' && mode === 'Online',
  }
}

export function buildSessionStats(sessions: SessionItem[]): SessionStats {
  const completed = sessions.filter((s) => s.status === 'completed')
  const missed = sessions.filter((s) => s.status === 'missed')
  const attended = completed.length
  const attendanceDenom = attended + missed.length
  const totalMinutes = completed.reduce((sum, s) => sum + s.duration, 0)

  return {
    totalSessions: sessions.filter(
      (s) => s.status !== 'cancelled' && s.status !== 'declined',
    ).length,
    totalHrs: totalMinutes > 0 ? Math.round((totalMinutes / 60) * 10) / 10 : 0,
    avgDurationMin:
      completed.length > 0 ? Math.round(totalMinutes / completed.length) : 0,
    attendanceRate:
      attendanceDenom > 0 ? Math.round((attended / attendanceDenom) * 100) : null,
  }
}

const STATUS_ORDER: Record<SessionDisplayStatus, number> = {
  live: 0,
  upcoming: 1,
  completed: 2,
  missed: 3,
  cancelled: 4,
  declined: 5,
}

export function sortSessions(sessions: SessionItem[]): SessionItem[] {
  return [...sessions].sort((a, b) => {
    if (STATUS_ORDER[a.status] !== STATUS_ORDER[b.status]) {
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    }
    const aTime = new Date(a.appointment.scheduledAt).getTime()
    const bTime = new Date(b.appointment.scheduledAt).getTime()
    if (a.status === 'upcoming') return aTime - bTime
    return bTime - aTime
  })
}

export function filterSessions(
  sessions: SessionItem[],
  options: {
    tab: SessionTab
    search: string
    subject: string
    mode: string
    status: string
  },
): SessionItem[] {
  const q = options.search.trim().toLowerCase()

  return sessions.filter((s) => {
    if (q) {
      const haystack = `${s.subject} ${s.tutor} ${s.date} ${s.appointment.scheduledAt}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    if (options.subject && s.subject !== options.subject) return false
    if (options.mode && s.mode !== options.mode) return false
    if (options.status && s.status !== options.status) return false
    if (options.tab === 'live') return s.status === 'live'
    if (options.tab === 'upcoming') return s.status === 'upcoming'
    if (options.tab === 'past') return s.status !== 'live' && s.status !== 'upcoming'
    return true
  })
}

export function getSessionTabCounts(sessions: SessionItem[]) {
  return {
    all: sessions.length,
    live: sessions.filter((s) => s.status === 'live').length,
    upcoming: sessions.filter((s) => s.status === 'upcoming').length,
    past: sessions.filter((s) => s.status !== 'live' && s.status !== 'upcoming').length,
  }
}

export function getElapsedLabel(startedAt: string): string {
  const start = new Date(startedAt).getTime()
  const mins = Math.floor((Date.now() - start) / 60_000)
  if (mins < 1) return 'Just started'
  if (mins < 60) return `${mins}m elapsed`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h}h ${m}m elapsed`
}

export function getUniqueSubjects(sessions: SessionItem[]): string[] {
  return [...new Set(sessions.map((s) => s.subject))].sort()
}
