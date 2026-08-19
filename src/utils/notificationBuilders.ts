import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import type { AppNotification } from '@/types/notification'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import type { UserRole } from '@/types'
import { isDoorBalanceNotificationDue } from '@/utils/bookingPayment'
import { isSessionReminderDue, supportsVideoSession } from '@/utils/sessionVideo'

const DERIVED_PREFIXES = ['session_', 'appt_', 'assignment_', 'admin_', 'message_', 'rating_'] as const

export function isDerivedNotificationId(id: string): boolean {
  return DERIVED_PREFIXES.some((prefix) => id.startsWith(prefix))
}

function formatApptWhen(scheduledAt: string): string {
  return new Date(scheduledAt).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function isUpcoming(iso: string): boolean {
  return new Date(iso).getTime() > Date.now()
}

function isRecent(iso: string, days = 7): boolean {
  return Date.now() - new Date(iso).getTime() <= days * 24 * 60 * 60 * 1000
}

function paymentMsLeft(paymentDueAt: string): number {
  return new Date(paymentDueAt).getTime() - Date.now()
}

function isPaymentReminderWindow(msLeft: number, targetHours: number): boolean {
  const targetMs = targetHours * 60 * 60 * 1000
  const windowMs = 20 * 60 * 1000
  return msLeft > 0 && msLeft <= targetMs && msLeft > targetMs - windowMs
}

export function shouldIncludeNotification(
  notification: AppNotification,
  prefs?: NotificationPreferences,
): boolean {
  if (!prefs) return true

  switch (notification.type) {
    case 'message_received':
      return prefs.pushMessage
    case 'session_reminder':
      return prefs.pushReminder
    case 'payment_reminder':
    case 'booking_cancelled':
    case 'booking_pending':
    case 'booking_confirmed':
    case 'booking_declined':
      return prefs.pushBooking
    case 'assignment_due':
    case 'assignment_submitted':
    case 'assignment_graded':
      return prefs.pushAssignment
    default:
      return true
  }
}

function daysUntilDue(dueDate: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export interface UnreadMessageSummary {
  conversationId: string
  otherName: string
  preview: string
  createdAt: string
}

export interface BuildNotificationsInput {
  role: UserRole
  appointments: Appointment[]
  assignments: Assignment[]
  appointmentsPath: string
  assignmentsPath: string
  unreadMessages?: UnreadMessageSummary[]
  notificationPrefs?: NotificationPreferences
  /** Appointment IDs the current user has already left a session rating for. */
  ratedAppointmentIds?: string[]
  adminVerificationCount?: number
  adminCredentialCount?: number
  adminPhotoCount?: number
}

export function buildDerivedNotifications(input: BuildNotificationsInput): AppNotification[] {
  const {
    role,
    appointments,
    assignments,
    appointmentsPath,
    assignmentsPath,
    adminVerificationCount = 0,
    adminCredentialCount = 0,
    adminPhotoCount = 0,
    unreadMessages = [],
    notificationPrefs,
    ratedAppointmentIds = [],
  } = input

  const ratedSet = new Set(ratedAppointmentIds)
  const notifications: AppNotification[] = []
  const now = new Date().toISOString()

  if (role === 'admin') {
    if (adminVerificationCount > 0) {
      notifications.push({
        id: 'admin_verification_queue',
        type: 'system',
        title: 'Tutor verifications pending',
        body: `${adminVerificationCount} application${adminVerificationCount === 1 ? '' : 's'} waiting for review.`,
        read: false,
        createdAt: now,
        link: '/admin?tab=verification',
      })
    }
    if (adminCredentialCount > 0) {
      notifications.push({
        id: 'admin_credentials_queue',
        type: 'system',
        title: 'Credential reviews pending',
        body: `${adminCredentialCount} credential${adminCredentialCount === 1 ? '' : 's'} waiting for review.`,
        read: false,
        createdAt: now,
        link: '/admin?tab=credentials',
      })
    }
    if (adminPhotoCount > 0) {
      notifications.push({
        id: 'admin_photos_queue',
        type: 'system',
        title: 'Profile photo reviews pending',
        body: `${adminPhotoCount} tutor photo${adminPhotoCount === 1 ? '' : 's'} waiting for review.`,
        read: false,
        createdAt: now,
        link: '/admin?tab=credentials',
      })
    }
    return notifications
  }

  for (const summary of unreadMessages) {
    notifications.push({
      id: `message_${summary.conversationId}`,
      type: 'message_received',
      title: `New message from ${summary.otherName}`,
      body: summary.preview,
      read: false,
      createdAt: summary.createdAt,
      link: `/messages/${summary.conversationId}`,
    })
  }

  for (const appointment of appointments) {
    const when = formatApptWhen(appointment.scheduledAt)
    const counterparty =
      role === 'tutor' ? appointment.studentName : appointment.tutorName

    if (role === 'tutor' && appointment.status === 'pending') {
      notifications.push({
        id: `appt_request_${appointment.id}`,
        type: 'booking_pending',
        title: 'New session request',
        body: `${appointment.studentName} requested ${appointment.subject} on ${when}.`,
        read: false,
        createdAt: appointment.createdAt,
        link: appointmentsPath,
      })
    }

    if (role === 'tutor' && isDoorBalanceNotificationDue(appointment)) {
      notifications.push({
        id: `appt_balance_due_1h_${appointment.id}`,
        type: 'payment_reminder',
        title: 'Confirm door balance',
        body: `Did you collect ₱${appointment.balanceDue.toLocaleString('en-PH')} from ${appointment.studentName} for ${appointment.subject} (${when})? Mark Balance received on Appointments.`,
        read: false,
        createdAt: now,
        link: appointmentsPath,
      })
    }

    if ((role === 'student' || role === 'parent') && appointment.status === 'pending') {
      notifications.push({
        id: `appt_pending_${appointment.id}`,
        type: 'booking_pending',
        title: 'Session request sent',
        body: `Waiting for ${appointment.tutorName} to confirm ${appointment.subject} on ${when}.`,
        read: false,
        createdAt: appointment.createdAt,
        link: appointmentsPath,
      })

      if (appointment.paymentStatus === 'unpaid' && appointment.paymentDueAt) {
        const msLeft = paymentMsLeft(appointment.paymentDueAt)
        if (isPaymentReminderWindow(msLeft, 12)) {
          notifications.push({
            id: `appt_payment_reminder_12h_${appointment.id}`,
            type: 'payment_reminder',
            title: 'Payment reminder — 12 hours left',
            body: `${appointment.subject} with ${appointment.tutorName} on ${when} — submit payment on your Appointments page.`,
            read: false,
            createdAt: now,
            link: appointmentsPath,
          })
        }
        if (isPaymentReminderWindow(msLeft, 2)) {
          notifications.push({
            id: `appt_payment_reminder_2h_${appointment.id}`,
            type: 'payment_reminder',
            title: 'Payment reminder — 2 hours left',
            body: `${appointment.subject} with ${appointment.tutorName} on ${when} — pay soon or the booking will be cancelled.`,
            read: false,
            createdAt: now,
            link: appointmentsPath,
          })
        }
      }
    }

    if (appointment.status === 'confirmed' && isUpcoming(appointment.scheduledAt)) {
      notifications.push({
        id: `appt_confirmed_${appointment.id}`,
        type: 'booking_confirmed',
        title: 'Session confirmed',
        body: `${appointment.subject} with ${counterparty} on ${when}.`,
        read: false,
        createdAt: appointment.updatedAt,
        link: appointmentsPath,
      })
    }

    if (
      (role === 'student' || role === 'parent') &&
      appointment.status === 'declined' &&
      isRecent(appointment.updatedAt)
    ) {
      const paidRefund =
        appointment.refundStatus != null ||
        appointment.paymentStatus === 'proof_submitted' ||
        appointment.paymentStatus === 'paid' ||
        appointment.paymentStatus === 'balance_due'
      notifications.push({
        id: `appt_declined_${appointment.id}`,
        type: 'booking_declined',
        title: paidRefund ? 'Declined — refund started' : 'Session request declined',
        body: paidRefund
          ? `${appointment.tutorName} declined your paid ${appointment.subject} request. Check Appointments or Sessions for the deposit refund.`
          : `${appointment.tutorName} declined your ${appointment.subject} request.`,
        read: false,
        createdAt: appointment.updatedAt,
        link: appointmentsPath,
      })
    }

    if (supportsVideoSession(appointment) && isSessionReminderDue(appointment.scheduledAt)) {
      const minutes = Math.max(
        0,
        Math.round((new Date(appointment.scheduledAt).getTime() - Date.now()) / 60_000),
      )
      notifications.push({
        id: `session_${appointment.id}`,
        type: 'session_reminder',
        title: 'Upcoming tutoring session',
        body:
          role === 'parent'
            ? minutes <= 0
              ? `${appointment.subject} with ${counterparty} is starting now. Your child joins from their student account.`
              : `${appointment.subject} with ${counterparty} starts in ${minutes} min. Your child joins from their student account.`
            : minutes <= 0
              ? `${appointment.subject} with ${counterparty} is starting now.`
              : `${appointment.subject} with ${counterparty} starts in ${minutes} min.`,
        read: false,
        createdAt: now,
        link:
          role === 'parent'
            ? appointmentsPath
            : `/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`,
      })
    }

    if (
      (role === 'student' || role === 'parent') &&
      appointment.status === 'completed' &&
      isRecent(appointment.updatedAt, 14) &&
      !ratedSet.has(appointment.id)
    ) {
      notifications.push({
        id: `rating_prompt_${appointment.id}`,
        type: 'system',
        title: 'Rate your session',
        body: `Leave private session feedback for ${appointment.tutorName} (${appointment.subject}). It also updates their public rating.`,
        read: false,
        createdAt: appointment.updatedAt,
        link: appointmentsPath,
      })
    }
  }

  for (const assignment of assignments) {
    const dueIn = daysUntilDue(assignment.dueDate)

    if ((role === 'student' || role === 'parent') && assignment.status === 'assigned') {
      notifications.push({
        id: `assignment_assigned_${assignment.id}`,
        type: 'assignment_due',
        title: 'New assignment',
        body: `${assignment.title} (${assignment.subject}) from ${assignment.tutorName}. Due ${formatApptWhen(assignment.dueDate)}.`,
        read: false,
        createdAt: assignment.createdAt,
        link: `${assignmentsPath}/${assignment.id}`,
      })

      if (dueIn >= 0 && dueIn <= 3) {
        notifications.push({
          id: `assignment_due_${assignment.id}`,
          type: 'assignment_due',
          title: dueIn === 0 ? 'Assignment due today' : 'Assignment due soon',
          body: `${assignment.title} is due ${dueIn === 0 ? 'today' : `in ${dueIn} day${dueIn === 1 ? '' : 's'}`}.`,
          read: false,
          createdAt: assignment.updatedAt,
          link: `${assignmentsPath}/${assignment.id}`,
        })
      }
    }

    if ((role === 'student' || role === 'parent') && assignment.status === 'returned') {
      notifications.push({
        id: `assignment_returned_${assignment.id}`,
        type: 'assignment_due',
        title: 'Assignment returned',
        body: `${assignment.title} was returned for revision. Please resubmit.`,
        read: false,
        createdAt: assignment.returnedAt ?? assignment.updatedAt,
        link: `${assignmentsPath}/${assignment.id}`,
      })
    }

    if (role === 'tutor' && assignment.status === 'submitted') {
      notifications.push({
        id: `assignment_submitted_${assignment.id}`,
        type: 'assignment_submitted',
        title: 'Assignment submitted',
        body: `${assignment.studentName} submitted ${assignment.title}. Ready to grade.`,
        read: false,
        createdAt: assignment.submittedAt ?? assignment.updatedAt,
        link: `${assignmentsPath}/${assignment.id}`,
      })
    }

    if ((role === 'student' || role === 'parent') && assignment.status === 'graded') {
      notifications.push({
        id: `assignment_graded_${assignment.id}`,
        type: 'assignment_graded',
        title: 'Assignment graded',
        body: `${assignment.title} was graded${assignment.grade ? `: ${assignment.grade}` : ''}.`,
        read: false,
        createdAt: assignment.gradedAt ?? assignment.updatedAt,
        link: `${assignmentsPath}/${assignment.id}`,
      })
    }
  }

  return notifications
    .filter((notification) => shouldIncludeNotification(notification, notificationPrefs))
    .sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}
