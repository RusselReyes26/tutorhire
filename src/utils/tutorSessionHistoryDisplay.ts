import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import { getSubjectColor } from '@/utils/assignmentDisplay'
import { collectedAmount, formatPeso } from '@/utils/tutorEarningsDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { getSubjectIcon } from '@/utils/tutorProfileDisplay'

export type TutorSessionHistoryFilterStatus = 'all' | 'completed' | 'cancelled'
export type TutorSessionHistoryFilterMode = 'all' | 'online' | 'home'

export interface TutorSessionHistoryItem {
  id: string
  appointment: Appointment
  studentId: string
  studentName: string
  studentGrade: string
  initials: string
  avatarStyle: { background: string; color: string }
  subject: string
  subjectIcon: string
  subjectColor: string
  topic: string
  scheduledAt: string
  weekday: string
  day: string
  monthYear: string
  time: string
  durationMinutes: number
  mode: 'online' | 'home'
  modeLabel: string
  historyStatus: 'completed' | 'cancelled'
  statusLabel: string
  rating: number | null
  earnings: number
  earningsLabel: string
  searchText: string
  dimmed: boolean
}

export interface TutorSessionHistoryStats {
  totalSessions: number
  totalHours: number
  avgRating: number | null
  earned: number
  cancelled: number
}

export interface TutorSessionHistoryFilters {
  studentId: string
  subject: string
  mode: TutorSessionHistoryFilterMode
  status: TutorSessionHistoryFilterStatus
  query: string
}

function isHistoryAppointment(appointment: Appointment): boolean {
  return (
    appointment.status === 'completed' ||
    appointment.status === 'cancelled' ||
    appointment.status === 'declined'
  )
}

function historyStatus(appointment: Appointment): 'completed' | 'cancelled' {
  return appointment.status === 'completed' ? 'completed' : 'cancelled'
}

function statusLabel(appointment: Appointment): string {
  if (appointment.status === 'completed') return 'Completed'
  if (appointment.status === 'declined') return 'Declined'
  if (appointment.cancellationReason?.trim()) {
    return appointment.cancellationReason.trim()
  }
  return 'Cancelled'
}

function modeKey(mode: Appointment['mode']): 'online' | 'home' {
  return mode === 'home' ? 'home' : 'online'
}

function modeLabel(mode: Appointment['mode']): string {
  return mode === 'home' ? 'Home Visit' : 'Online'
}

function formatTopic(appointment: Appointment): string {
  const notes = appointment.notes?.trim()
  if (notes) return notes
  return `${appointment.subject} session`
}

function monthGroupKey(iso: string): string {
  const date = new Date(iso)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function monthGroupLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function buildTutorSessionHistoryItems(input: {
  appointments: Appointment[]
  ratingsByAppointment: Record<string, TutorRating>
  studentGrades: Record<string, string>
}): TutorSessionHistoryItem[] {
  const { appointments, ratingsByAppointment, studentGrades } = input

  return appointments
    .filter(isHistoryAppointment)
    .map((appointment) => {
      const scheduled = new Date(appointment.scheduledAt)
      const status = historyStatus(appointment)
      const rating = ratingsByAppointment[appointment.id]?.rating ?? null
      const earnings =
        status === 'completed' ? collectedAmount(appointment) : 0

      return {
        id: appointment.id,
        appointment,
        studentId: appointment.studentId,
        studentName: appointment.studentName,
        studentGrade: studentGrades[appointment.studentId] ?? '',
        initials: getInitials(appointment.studentName),
        avatarStyle: getAvatarStyle(appointment.studentId),
        subject: appointment.subject,
        subjectIcon: getSubjectIcon(appointment.subject),
        subjectColor: getSubjectColor(appointment.subject).color,
        topic: formatTopic(appointment),
        scheduledAt: appointment.scheduledAt,
        weekday: scheduled.toLocaleDateString('en-US', { weekday: 'short' }),
        day: String(scheduled.getDate()),
        monthYear: scheduled.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        time: scheduled.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        durationMinutes: appointment.durationMinutes,
        mode: modeKey(appointment.mode),
        modeLabel: modeLabel(appointment.mode),
        historyStatus: status,
        statusLabel: statusLabel(appointment),
        rating,
        earnings,
        earningsLabel:
          status === 'completed' && earnings > 0
            ? `+${formatPeso(earnings)}`
            : status === 'completed'
              ? formatPeso(0)
              : formatPeso(0),
        searchText: `${appointment.studentName} ${appointment.subject} ${formatTopic(appointment)}`.toLowerCase(),
        dimmed: status === 'cancelled',
      }
    })
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
}

export function buildTutorSessionHistoryStats(items: TutorSessionHistoryItem[]): TutorSessionHistoryStats {
  const completed = items.filter((item) => item.historyStatus === 'completed')
  const cancelled = items.filter((item) => item.historyStatus === 'cancelled')
  const totalMinutes = completed.reduce((sum, item) => sum + item.durationMinutes, 0)
  const ratings = completed
    .map((item) => item.rating)
    .filter((value): value is number => value !== null)

  return {
    totalSessions: items.length,
    totalHours: totalMinutes > 0 ? Math.round((totalMinutes / 60) * 10) / 10 : 0,
    avgRating:
      ratings.length > 0
        ? Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10
        : null,
    earned: completed.reduce((sum, item) => sum + item.earnings, 0),
    cancelled: cancelled.length,
  }
}

export function getTutorSessionHistoryStudents(
  items: TutorSessionHistoryItem[],
): { id: string; name: string }[] {
  const map = new Map<string, string>()
  for (const item of items) {
    map.set(item.studentId, item.studentName)
  }
  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function getTutorSessionHistorySubjects(items: TutorSessionHistoryItem[]): string[] {
  return [...new Set(items.map((item) => item.subject))].sort((a, b) => a.localeCompare(b))
}

export function filterTutorSessionHistory(
  items: TutorSessionHistoryItem[],
  filters: TutorSessionHistoryFilters,
): TutorSessionHistoryItem[] {
  const query = filters.query.trim().toLowerCase()

  return items.filter((item) => {
    if (filters.studentId !== 'all' && item.studentId !== filters.studentId) return false
    if (filters.subject !== 'all' && item.subject !== filters.subject) return false
    if (filters.mode !== 'all' && item.mode !== filters.mode) return false
    if (filters.status !== 'all' && item.historyStatus !== filters.status) return false
    if (query && !item.searchText.includes(query)) return false
    return true
  })
}

export function groupTutorSessionHistoryByMonth(
  items: TutorSessionHistoryItem[],
): { key: string; label: string; items: TutorSessionHistoryItem[] }[] {
  const groups = new Map<string, TutorSessionHistoryItem[]>()

  for (const item of items) {
    const key = monthGroupKey(item.scheduledAt)
    const existing = groups.get(key)
    if (existing) existing.push(item)
    else groups.set(key, [item])
  }

  return [...groups.entries()]
    .map(([key, groupItems]) => ({
      key,
      label: monthGroupLabel(groupItems[0].scheduledAt),
      items: groupItems,
    }))
    .sort((a, b) => b.key.localeCompare(a.key))
}

export function renderStarCount(rating: number | null): number {
  if (rating === null) return 0
  return Math.max(0, Math.min(5, Math.round(rating)))
}
