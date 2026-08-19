import type { Appointment, AppointmentStatus } from '@/types/appointment'
import { formatMeetingPlaceLabel } from '@/utils/rosarioAddress'

export function formatApptTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatApptDateBlock(iso: string): { month: string; day: number } {
  const date = new Date(iso)
  return {
    month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: date.getDate(),
  }
}

export function getSessionLocationLabel(appointment: Appointment): string | null {
  if (appointment.mode === 'online') return 'Online session'
  if (appointment.mode === 'home') {
    if (appointment.meetingPlace === 'tutor_home') {
      return `Face-to-face · ${formatMeetingPlaceLabel('tutor_home')}`
    }
    if (appointment.meetingPlace === 'student_home') {
      return `Face-to-face · ${formatMeetingPlaceLabel('student_home')}`
    }
    return 'Home-based session'
  }
  return 'Online or home-based'
}

export function countAppointmentsByStatus(
  appointments: Appointment[],
): Record<'pending' | 'confirmed' | 'completed' | 'cancelled', number> {
  return appointments.reduce(
    (counts, appointment) => {
      if (appointment.status === 'pending') counts.pending += 1
      else if (appointment.status === 'confirmed') counts.confirmed += 1
      else if (appointment.status === 'completed') counts.completed += 1
      else if (appointment.status === 'cancelled' || appointment.status === 'declined') {
        counts.cancelled += 1
      }
      return counts
    },
    { pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
  )
}

export function isUpcomingStatus(status: AppointmentStatus): boolean {
  return status === 'pending' || status === 'confirmed'
}

export function isPastStatus(status: AppointmentStatus): boolean {
  return status === 'completed' || status === 'cancelled' || status === 'declined'
}

/** Pending/confirmed and the scheduled session window has not ended yet. */
export function isUpcomingAppointment(
  appointment: Pick<Appointment, 'status' | 'scheduledAt' | 'durationMinutes' | 'demoJoinAnytime'>,
): boolean {
  if (appointment.demoJoinAnytime === true && isUpcomingStatus(appointment.status)) return true
  return (
    isUpcomingStatus(appointment.status) &&
    !isSessionEnded(appointment.scheduledAt, appointment.durationMinutes)
  )
}

/** Terminal status, or still open but the scheduled time has already passed. */
export function isPastAppointment(
  appointment: Pick<Appointment, 'status' | 'scheduledAt' | 'durationMinutes' | 'demoJoinAnytime'>,
): boolean {
  if (appointment.demoJoinAnytime === true && isUpcomingStatus(appointment.status)) return false
  if (isPastStatus(appointment.status)) return true
  return (
    isUpcomingStatus(appointment.status) &&
    isSessionEnded(appointment.scheduledAt, appointment.durationMinutes)
  )
}

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'] as const

export function getRatingLabel(stars: number): string {
  return RATING_LABELS[stars] ?? 'Select a rating'
}

export function isSameCalendarDay(iso: string, reference = new Date()): boolean {
  const date = new Date(iso)
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  )
}

export function isSessionEnded(scheduledAt: string, durationMinutes: number): boolean {
  const end = new Date(scheduledAt).getTime() + durationMinutes * 60 * 1000
  return Date.now() > end
}

export function formatDateDivider(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function daysUntilDate(iso: string): number {
  const target = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000))
}

export function countTutorAppointmentStats(appointments: Appointment[]): {
  pending: number
  today: number
  completed: number
  cancelled: number
} {
  const now = new Date()
  return appointments.reduce(
    (counts, appointment) => {
      if (appointment.status === 'pending') counts.pending += 1
      if (
        (appointment.status === 'pending' || appointment.status === 'confirmed') &&
        isSameCalendarDay(appointment.scheduledAt, now)
      ) {
        counts.today += 1
      }
      if (appointment.status === 'completed') counts.completed += 1
      if (appointment.status === 'cancelled' || appointment.status === 'declined') {
        counts.cancelled += 1
      }
      return counts
    },
    { pending: 0, today: 0, completed: 0, cancelled: 0 },
  )
}

export function groupAppointmentsByDate(
  appointments: Appointment[],
): { dateKey: string; label: string; items: Appointment[] }[] {
  const groups = new Map<string, Appointment[]>()

  for (const appointment of appointments) {
    const date = new Date(appointment.scheduledAt)
    const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    const existing = groups.get(dateKey) ?? []
    existing.push(appointment)
    groups.set(dateKey, existing)
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, items]) => ({
      dateKey: items[0]!.scheduledAt,
      label: formatDateDivider(items[0]!.scheduledAt),
      items: items.sort(
        (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
      ),
    }))
}

export function filterAppointmentsBySearch(
  appointments: Appointment[],
  query: string,
): Appointment[] {
  const q = query.trim().toLowerCase()
  if (!q) return appointments
  return appointments.filter(
    (appointment) =>
      appointment.studentName.toLowerCase().includes(q) ||
      appointment.subject.toLowerCase().includes(q) ||
      appointment.notes.toLowerCase().includes(q),
  )
}
