import type { UserRole } from '@/types'
import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import type { AppNotification } from '@/types/notification'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import {
  expireUnpaidAppointmentsForTutor,
  expireUnpaidAppointmentsForUser,
} from '@/services/appointmentPayments'
import {
  getParentAppointments,
  getStudentAppointments,
  getTutorAppointments,
} from '@/services/appointments'
import { getAssignmentsForStudents, getStudentAssignments, getTutorAssignments } from '@/services/assignments'
import { getPendingApplications } from '@/services/admin'
import { countPendingParentVerifications } from '@/services/parentVerification'
import { getLinkedStudents } from '@/services/parents'
import { getStudentProfile } from '@/services/students'
import { getTutorProfile } from '@/services/tutors'
import { getUserProfile } from '@/services/users'
import {
  getUnreadMessageSummaries,
  listConversationsForUser,
} from '@/services/messages'
import {
  listNotifications,
  markAllNotificationsReadFirestore,
  markNotificationReadFirestore,
  syncDerivedNotifications,
} from '@/services/notificationsFirestore'
import { listPendingCredentialReviews } from '@/services/tutorCredentials'
import { listPendingProfilePhotoReviews } from '@/services/tutorProfilePhotos'
import { listRatingsByRater } from '@/services/ratings'
import { buildDerivedNotifications } from '@/utils/notificationBuilders'

export const NOTIFICATIONS_UPDATED_EVENT = 'tutorhire:notifications-updated'

function storageKey(userId: string): string {
  return `tutorhire_notifications_${userId}`
}

function readLocal(userId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    return JSON.parse(raw) as AppNotification[]
  } catch {
    return []
  }
}

function writeLocal(userId: string, notifications: AppNotification[]): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(notifications))
  } catch {
    /* ignore */
  }
}

function emitUpdated(): void {
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT))
}

function pathsForRole(role: UserRole) {
  if (role === 'tutor') {
    return { appointmentsPath: '/tutor/appointments', assignmentsPath: '/tutor/assignments' }
  }
  if (role === 'parent') {
    return { appointmentsPath: '/parent/appointments', assignmentsPath: '/parent/assignments' }
  }
  if (role === 'admin') {
    return { appointmentsPath: '/admin', assignmentsPath: '/admin' }
  }
  return { appointmentsPath: '/student/appointments', assignmentsPath: '/student/assignments' }
}

export function getNotifications(userId: string): AppNotification[] {
  return readLocal(userId).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export function getUnreadCount(userId: string): number {
  return getNotifications(userId).filter((n) => !n.read).length
}

export async function refreshNotifications(userId: string): Promise<AppNotification[]> {
  try {
    const notifications = await listNotifications(userId)
    writeLocal(userId, notifications)
    return notifications
  } catch {
    return getNotifications(userId)
  }
}

export function markNotificationRead(userId: string, notificationId: string): void {
  const updated = readLocal(userId).map((n) =>
    n.id === notificationId ? { ...n, read: true } : n,
  )
  writeLocal(userId, updated)
  emitUpdated()
  void markNotificationReadFirestore(userId, notificationId).catch(() => {
    /* local state already updated */
  })
}

export function markAllNotificationsRead(userId: string): void {
  writeLocal(
    userId,
    readLocal(userId).map((n) => ({ ...n, read: true })),
  )
  emitUpdated()
  void markAllNotificationsReadFirestore(userId).catch(() => {
    /* local state already updated */
  })
}

export async function syncUserNotifications(
  userId: string,
  role: UserRole,
): Promise<AppNotification[]> {
  const { appointmentsPath, assignmentsPath } = pathsForRole(role)

  try {
    if (role === 'tutor') {
      await expireUnpaidAppointmentsForTutor(userId).catch(() => {
        /* best-effort when user is online */
      })
    } else if (role === 'student' || role === 'parent') {
      await expireUnpaidAppointmentsForUser(userId).catch(() => {
        /* best-effort when user is online */
      })
    }

    if (role === 'admin') {
      const [pendingApps, pendingParents, credentialQueue, photoQueue] = await Promise.all([
        getPendingApplications(),
        countPendingParentVerifications(),
        listPendingCredentialReviews(),
        listPendingProfilePhotoReviews(),
      ])
      const synced = await syncDerivedNotifications(userId, {
        role,
        appointments: [],
        assignments: [],
        appointmentsPath,
        assignmentsPath,
        adminVerificationCount: pendingApps.length + pendingParents,
        adminCredentialCount: credentialQueue.length,
        adminPhotoCount: photoQueue.length,
      })
      emitUpdated()
      return synced
    }

    let appointments: Appointment[] = []
    let assignments: Assignment[] = []
    let unreadMessages: Awaited<ReturnType<typeof getUnreadMessageSummaries>> = []
    let notificationPrefs: NotificationPreferences | undefined
    let ratedAppointmentIds: string[] = []

    if (role === 'tutor') {
      const conversations = await listConversationsForUser(userId)
      const tutorProfile = await getTutorProfile(userId)
      notificationPrefs = tutorProfile?.notificationPreferences
      ;[appointments, assignments, unreadMessages] = await Promise.all([
        getTutorAppointments(userId),
        getTutorAssignments(userId),
        getUnreadMessageSummaries(userId, conversations),
      ])
    } else if (role === 'parent') {
      const linked = await getLinkedStudents(userId)
      const conversations = await listConversationsForUser(userId)
      const parentProfile = await getUserProfile(userId)
      notificationPrefs = parentProfile?.notificationPreferences
      ;[appointments, assignments, unreadMessages] = await Promise.all([
        getParentAppointments(userId),
        getAssignmentsForStudents(linked.map((s) => s.uid)),
        getUnreadMessageSummaries(userId, conversations),
      ])
      const given = await listRatingsByRater(userId).catch(() => [])
      ratedAppointmentIds = given.map((r) => r.appointmentId)
    } else if (role === 'student') {
      const conversations = await listConversationsForUser(userId)
      const studentProfile = await getStudentProfile(userId)
      notificationPrefs = studentProfile?.notificationPreferences
      ;[appointments, assignments, unreadMessages] = await Promise.all([
        getStudentAppointments(userId),
        getStudentAssignments(userId),
        getUnreadMessageSummaries(userId, conversations),
      ])
      const given = await listRatingsByRater(userId).catch(() => [])
      ratedAppointmentIds = given.map((r) => r.appointmentId)
    }

    const synced = await syncDerivedNotifications(userId, {
      role,
      appointments,
      assignments,
      appointmentsPath,
      assignmentsPath,
      unreadMessages,
      notificationPrefs,
      ratedAppointmentIds,
    })
    emitUpdated()
    return synced
  } catch {
    const localOnly = buildDerivedNotifications({
      role,
      appointments: [],
      assignments: [],
      appointmentsPath,
      assignmentsPath,
    })
    if (localOnly.length > 0) {
      writeLocal(userId, localOnly)
      emitUpdated()
      return localOnly
    }
    return getNotifications(userId)
  }
}

/** @deprecated Use syncUserNotifications */
export async function syncSessionReminders(
  userId: string,
  appointments: Parameters<typeof syncDerivedNotifications>[1]['appointments'],
  appointmentsPath: string,
): Promise<AppNotification[]> {
  return syncDerivedNotifications(userId, {
    role: 'student',
    appointments,
    assignments: [],
    appointmentsPath,
    assignmentsPath: '/student/assignments',
  })
}
