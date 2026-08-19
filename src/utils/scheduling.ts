import type { AvailabilitySlot } from '@/types/tutor'
import type { Appointment, BookableSlot } from '@/types/appointment'

/** Earliest a session can start relative to now (matches Available slots filtering). */
export const BOOKING_LEAD_MINUTES = 30

/** Statuses that occupy the tutor/student calendar for overlap checks. */
export const BUSY_APPOINTMENT_STATUSES = new Set<Appointment['status']>([
  'pending',
  'confirmed',
])

const DAY_INDEX: Record<AvailabilitySlot['day'], number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
}

function parseTime(time: string): { hours: number; minutes: number } {
  const [hours, minutes] = time.split(':').map(Number)
  return { hours, minutes }
}

function overlaps(
  slotStart: Date,
  slotEnd: Date,
  bookedStart: Date,
  bookedEnd: Date,
): boolean {
  return slotStart < bookedEnd && slotEnd > bookedStart
}

function sessionEnd(start: Date, durationMinutes: number): Date {
  return new Date(start.getTime() + durationMinutes * 60 * 1000)
}

function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

export function availabilitySlotKey(slot: AvailabilitySlot): string {
  return `${slot.day}|${slot.startTime}|${slot.endTime}`
}

export function isSameAvailabilitySlot(a: AvailabilitySlot, b: AvailabilitySlot): boolean {
  return a.day === b.day && a.startTime === b.startTime && a.endTime === b.endTime
}

/** Keep first occurrence of each exact day + start + end. */
export function dedupeAvailabilitySlots(slots: AvailabilitySlot[]): AvailabilitySlot[] {
  const seen = new Set<string>()
  const unique: AvailabilitySlot[] = []
  for (const slot of slots) {
    const key = availabilitySlotKey(slot)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(slot)
  }
  return unique
}

export function hasExactAvailabilityDuplicate(
  slots: AvailabilitySlot[],
  candidate: AvailabilitySlot,
): boolean {
  return slots.some((slot) => isSameAvailabilitySlot(slot, candidate))
}

export function earliestBookableStart(from = new Date()): Date {
  return new Date(from.getTime() + BOOKING_LEAD_MINUTES * 60 * 1000)
}

/** Local `YYYY-MM-DDTHH:mm` for datetime-local min/value. */
export function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function isBookableStartTime(
  isoOrLocal: string,
  from = new Date(),
  leadMinutes = BOOKING_LEAD_MINUTES,
): boolean {
  const start = new Date(isoOrLocal)
  if (Number.isNaN(start.getTime())) return false
  return start.getTime() >= from.getTime() + leadMinutes * 60 * 1000
}

/** True when the full session window fits inside one of the tutor's weekly availability ranges. */
export function isWithinTutorAvailability(
  scheduledAt: string,
  durationMinutes: number,
  availability: AvailabilitySlot[],
): boolean {
  if (availability.length === 0) return false

  const start = new Date(scheduledAt)
  if (Number.isNaN(start.getTime())) return false

  const end = sessionEnd(start, durationMinutes)
  // Weekly windows are same-day; reject overnight spans.
  if (
    start.getFullYear() !== end.getFullYear() ||
    start.getMonth() !== end.getMonth() ||
    start.getDate() !== end.getDate()
  ) {
    return false
  }

  const daySlots = availability.filter((slot) => DAY_INDEX[slot.day] === start.getDay())
  if (daySlots.length === 0) return false

  const startMins = minutesOfDay(start)
  const endMins = minutesOfDay(end)

  return daySlots.some((slot) => {
    const { hours: startH, minutes: startM } = parseTime(slot.startTime)
    const { hours: endH, minutes: endM } = parseTime(slot.endTime)
    const windowStart = startH * 60 + startM
    const windowEnd = endH * 60 + endM
    if (windowEnd <= windowStart) return false
    return startMins >= windowStart && endMins <= windowEnd
  })
}

type BusyAppointment = Pick<
  Appointment,
  'id' | 'scheduledAt' | 'durationMinutes' | 'status'
>

/** Returns the first busy appointment that overlaps the proposed window, if any. */
export function findOverlappingAppointment(
  scheduledAt: string,
  durationMinutes: number,
  appointments: BusyAppointment[],
  options?: { excludeAppointmentId?: string },
): BusyAppointment | null {
  const start = new Date(scheduledAt)
  if (Number.isNaN(start.getTime())) return null

  const end = sessionEnd(start, durationMinutes)

  for (const appt of appointments) {
    if (options?.excludeAppointmentId && appt.id === options.excludeAppointmentId) continue
    if (!BUSY_APPOINTMENT_STATUSES.has(appt.status)) continue

    const bookedStart = new Date(appt.scheduledAt)
    if (Number.isNaN(bookedStart.getTime())) continue
    const bookedEnd = sessionEnd(bookedStart, appt.durationMinutes)

    if (overlaps(start, end, bookedStart, bookedEnd)) return appt
  }

  return null
}

export function generateBookableSlots(
  availability: AvailabilitySlot[],
  bookedAppointments: Appointment[],
  daysAhead = 28,
): BookableSlot[] {
  if (availability.length === 0) return []

  const slots: BookableSlot[] = []
  const now = new Date()
  const minStart = earliestBookableStart(now)
  const startDate = new Date(now)
  startDate.setHours(0, 0, 0, 0)

  for (let offset = 0; offset < daysAhead; offset++) {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + offset)
    const dayOfWeek = date.getDay()

    const daySlots = availability.filter((slot) => DAY_INDEX[slot.day] === dayOfWeek)

    for (const daySlot of daySlots) {
      const { hours: startH, minutes: startM } = parseTime(daySlot.startTime)
      const { hours: endH, minutes: endM } = parseTime(daySlot.endTime)

      const cursor = new Date(date)
      cursor.setHours(startH, startM, 0, 0)

      const windowEnd = new Date(date)
      windowEnd.setHours(endH, endM, 0, 0)

      if (windowEnd <= cursor) continue

      while (cursor < windowEnd) {
        const slotEnd = new Date(cursor)
        slotEnd.setHours(cursor.getHours() + 1)

        if (slotEnd > windowEnd) break

        if (cursor < minStart) {
          cursor.setHours(cursor.getHours() + 1)
          continue
        }

        const isBooked = Boolean(
          findOverlappingAppointment(cursor.toISOString(), 60, bookedAppointments),
        )

        if (!isBooked) {
          slots.push({
            value: cursor.toISOString(),
            label: cursor.toLocaleString('en-PH', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            }),
          })
        }

        cursor.setHours(cursor.getHours() + 1)
      }
    }
  }

  return slots
}

export function formatAppointmentDate(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export const STATUS_LABELS: Record<Appointment['status'], string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  declined: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Completed',
}

export const STATUS_COLORS: Record<Appointment['status'], string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-green-100 text-green-800',
  declined: 'bg-red-100 text-red-800',
  cancelled: 'bg-slate-100 text-slate-600',
  completed: 'bg-blue-100 text-blue-800',
}
