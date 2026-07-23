import type { UserRole } from '@/types'

/** Shared in-app notification toggles for student, tutor, and parent. */
export interface NotificationPreferences {
  /** In-app bell: booking status & payment alerts. */
  pushBooking: boolean
  /** In-app bell: new messages. */
  pushMessage: boolean
  /** In-app bell: assignment updates. */
  pushAssignment: boolean
  /** In-app bell: ~10 min before an online session. */
  pushReminder: boolean
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  pushBooking: true,
  pushMessage: true,
  pushAssignment: true,
  pushReminder: true,
}

export type NotifPrefRow = {
  label: string
  desc: string
  key: keyof NotificationPreferences
  icon: string
  iconColor: string
}

const SHARED_ROWS: NotifPrefRow[] = [
  {
    label: 'Booking & payments',
    desc: 'Confirmations, payment reminders, and booking status changes',
    key: 'pushBooking',
    icon: 'ph:calendar-check',
    iconColor: '#06b6d4',
  },
  {
    label: 'New Messages',
    desc: 'When you receive a new message',
    key: 'pushMessage',
    icon: 'ph:chat-circle-dots',
    iconColor: '#8b5cf6',
  },
  {
    label: 'Assignment Updates',
    desc: 'When assignments are due, graded, submitted, or updated',
    key: 'pushAssignment',
    icon: 'ph:notebook',
    iconColor: '#f59e0b',
  },
  {
    label: 'Session Reminders',
    desc: 'Bell alert ~10 minutes before an online session',
    key: 'pushReminder',
    icon: 'ph:bell-ringing',
    iconColor: '#f43f5e',
  },
]

const TUTOR_ROWS: NotifPrefRow[] = [
  {
    label: 'Booking & payments',
    desc: 'Session requests, confirms, cancels, and door-balance alerts',
    key: 'pushBooking',
    icon: 'ph:calendar-check',
    iconColor: '#06b6d4',
  },
  {
    label: 'New Messages',
    desc: 'When you receive a new message',
    key: 'pushMessage',
    icon: 'ph:chat-circle-dots',
    iconColor: '#8b5cf6',
  },
  {
    label: 'Assignment Updates',
    desc: 'When a student submits work ready to grade',
    key: 'pushAssignment',
    icon: 'ph:notebook',
    iconColor: '#f59e0b',
  },
  {
    label: 'Session Reminders',
    desc: 'Bell alert ~10 minutes before an online session',
    key: 'pushReminder',
    icon: 'ph:bell-ringing',
    iconColor: '#f43f5e',
  },
]

export function getNotifPrefRows(role: UserRole): NotifPrefRow[] {
  if (role === 'tutor') return TUTOR_ROWS
  return SHARED_ROWS
}

export function mapNotificationPreferences(
  raw: unknown,
): NotificationPreferences {
  const prefs =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : undefined
  return {
    pushBooking:
      typeof prefs?.pushBooking === 'boolean'
        ? prefs.pushBooking
        : DEFAULT_NOTIFICATION_PREFERENCES.pushBooking,
    pushMessage:
      typeof prefs?.pushMessage === 'boolean'
        ? prefs.pushMessage
        : DEFAULT_NOTIFICATION_PREFERENCES.pushMessage,
    pushAssignment:
      typeof prefs?.pushAssignment === 'boolean'
        ? prefs.pushAssignment
        : DEFAULT_NOTIFICATION_PREFERENCES.pushAssignment,
    pushReminder:
      typeof prefs?.pushReminder === 'boolean'
        ? prefs.pushReminder
        : DEFAULT_NOTIFICATION_PREFERENCES.pushReminder,
  }
}
