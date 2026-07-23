import type { Appointment } from '@/types/appointment'
import { buildJitsiRoomName, JITSI_DOMAIN } from '@/utils/jitsiMeet'

export function buildJitsiRoomUrl(appointmentId: string, displayName: string): string {
  const room = buildJitsiRoomName(appointmentId)
  const hash = encodeURIComponent(`userInfo.displayName="${displayName}"`)
  return `https://${JITSI_DOMAIN}/${room}#${hash}`
}

export function supportsVideoSession(appointment: Appointment): boolean {
  return (
    appointment.status === 'confirmed' &&
    (appointment.mode === 'online' || appointment.mode === 'both')
  )
}

export function isSessionJoinWindow(
  scheduledAt: string,
  durationMinutes: number,
  bufferMinutes = 15,
): boolean {
  const start = new Date(scheduledAt).getTime()
  const end = start + durationMinutes * 60 * 1000
  const now = Date.now()
  return now >= start - bufferMinutes * 60 * 1000 && now <= end + bufferMinutes * 60 * 1000
}

export function minutesUntilSession(scheduledAt: string): number {
  return Math.round((new Date(scheduledAt).getTime() - Date.now()) / 60_000)
}

export function isSessionStartingSoon(scheduledAt: string, withinMinutes = 60): boolean {
  const minutes = minutesUntilSession(scheduledAt)
  return minutes >= 0 && minutes <= withinMinutes
}

/** Bell notification window — session starting within this many minutes. */
export const SESSION_REMINDER_MINUTES = 10

export function isSessionReminderDue(scheduledAt: string): boolean {
  return isSessionStartingSoon(scheduledAt, SESSION_REMINDER_MINUTES)
}
