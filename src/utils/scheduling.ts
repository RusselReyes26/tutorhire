import type { AvailabilitySlot } from '@/types/tutor'
import type { Appointment, BookableSlot } from '@/types/appointment'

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

export function generateBookableSlots(
  availability: AvailabilitySlot[],
  bookedAppointments: Appointment[],
  daysAhead = 28,
): BookableSlot[] {
  if (availability.length === 0) return []

  const slots: BookableSlot[] = []
  const now = new Date()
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

        // Require at least 30 minutes from now
        const minStart = new Date(now.getTime() + 30 * 60 * 1000)
        if (cursor < minStart) {
          cursor.setHours(cursor.getHours() + 1)
          continue
        }

        const isBooked = bookedAppointments.some((appt) => {
          if (appt.status === 'declined' || appt.status === 'cancelled') return false
          const bookedStart = new Date(appt.scheduledAt)
          const bookedEnd = new Date(bookedStart)
          bookedEnd.setMinutes(bookedEnd.getMinutes() + appt.durationMinutes)
          return overlaps(cursor, slotEnd, bookedStart, bookedEnd)
        })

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
