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

export function isDemoAnytimeSession(
  appointment: Pick<Appointment, 'demoJoinAnytime' | 'status'>,
): boolean {
  return appointment.demoJoinAnytime === true && appointment.status === 'confirmed'
}

export function sessionStartMs(scheduledAt: string): number {
  return new Date(scheduledAt).getTime()
}

export function sessionEndMs(scheduledAt: string, durationMinutes: number): number {
  return sessionStartMs(scheduledAt) + durationMinutes * 60 * 1000
}

/** 15 minutes before start through the scheduled end. No extra time after the hour. */
export function isSessionJoinWindow(
  scheduledAt: string,
  durationMinutes: number,
  earlyJoinMinutes = 15,
): boolean {
  const start = sessionStartMs(scheduledAt)
  const end = sessionEndMs(scheduledAt, durationMinutes)
  const now = Date.now()
  return now >= start - earlyJoinMinutes * 60 * 1000 && now < end
}

export function isScheduledSessionOver(appointment: Pick<Appointment, 'scheduledAt' | 'durationMinutes'>): boolean {
  return Date.now() > sessionEndMs(appointment.scheduledAt, appointment.durationMinutes)
}

export function isVideoSessionRole(role: string | undefined): boolean {
  return role === 'student' || role === 'tutor'
}

export function canJoinVideoSession(appointment: Appointment, earlyJoinMinutes = 15): boolean {
  if (!supportsVideoSession(appointment)) return false
  if (isDemoAnytimeSession(appointment)) return true
  if (appointment.videoSessionClosedAt) return false
  return isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes, earlyJoinMinutes)
}

/** Join button / URL entry — parents never enter the video room. */
export function viewerCanJoinVideoSession(
  appointment: Appointment,
  role: string | undefined,
): boolean {
  if (!isVideoSessionRole(role)) return false
  return canJoinVideoSession(appointment)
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
