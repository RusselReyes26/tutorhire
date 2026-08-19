import { FieldValue, getFirestore, type Timestamp } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { createNotification, notificationExists } from './notifications'
import { sendOptionalEmail } from './email'

const BOOKING_PAYMENT_DUE_HOURS = 24
const PAYMENT_REMINDER_12H_MS = 12 * 60 * 60 * 1000
const PAYMENT_REMINDER_2H_MS = 2 * 60 * 60 * 1000
const PAYMENT_REMINDER_WINDOW_MS = 20 * 60 * 1000
const SESSION_REMINDER_MINUTES = 10

interface AppointmentDoc {
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  parentId?: string | null
  subject: string
  mode: string
  status: string
  paymentStatus?: string
  paymentDueAt?: string
  scheduledAt: string
  durationMinutes?: number
  balanceDue?: number
}

interface NotificationPrefs {
  pushBooking: boolean
  pushReminder: boolean
}

function toIsoString(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return null
}

function mapAppointment(id: string, data: FirebaseFirestore.DocumentData): AppointmentDoc {
  return {
    tutorId: (data.tutorId as string) ?? '',
    tutorName: (data.tutorName as string) ?? 'Tutor',
    studentId: (data.studentId as string) ?? '',
    studentName: (data.studentName as string) ?? 'Student',
    parentId: (data.parentId as string | null | undefined) ?? null,
    subject: (data.subject as string) ?? 'Session',
    mode: (data.mode as string) ?? 'online',
    status: (data.status as string) ?? 'pending',
    paymentStatus: data.paymentStatus as string | undefined,
    paymentDueAt: toIsoString(data.paymentDueAt) ?? undefined,
    scheduledAt: toIsoString(data.scheduledAt) ?? new Date(0).toISOString(),
    durationMinutes: Number(data.durationMinutes) || 60,
    balanceDue: Number(data.balanceDue) || 0,
  }
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function appointmentsPathForRole(role: string): string {
  if (role === 'tutor') return '/tutor/appointments'
  if (role === 'parent') return '/parent/appointments'
  return '/student/appointments'
}

async function getUserEmailAndRole(userId: string): Promise<{ email: string; role: string } | null> {
  const snap = await getFirestore().doc(`users/${userId}`).get()
  if (!snap.exists) return null
  const data = snap.data() ?? {}
  return {
    email: ((data.email as string) ?? '').trim().toLowerCase(),
    role: (data.role as string) ?? 'student',
  }
}

async function getNotificationPrefs(userId: string, role: string): Promise<NotificationPrefs> {
  const db = getFirestore()
  let prefs: Partial<NotificationPrefs> = {}

  if (role === 'student') {
    const snap = await db.doc(`students/${userId}`).get()
    prefs = (snap.data()?.notificationPreferences as Partial<NotificationPrefs> | undefined) ?? {}
  } else if (role === 'tutor') {
    const snap = await db.doc(`tutors/${userId}`).get()
    prefs = (snap.data()?.notificationPreferences as Partial<NotificationPrefs> | undefined) ?? {}
  } else if (role === 'parent') {
    const snap = await db.doc(`users/${userId}`).get()
    prefs = (snap.data()?.notificationPreferences as Partial<NotificationPrefs> | undefined) ?? {}
  }

  return {
    pushBooking: prefs.pushBooking !== false,
    pushReminder: prefs.pushReminder !== false,
  }
}

async function notifyPayers(
  appointment: AppointmentDoc,
  appointmentId: string,
  input: {
    notificationId: string
    type: 'payment_reminder' | 'booking_cancelled'
    title: string
    body: string
    emailSubject: string
    emailHtml: string
  },
): Promise<void> {
  const payerIds = appointment.parentId
    ? [appointment.parentId, appointment.studentId]
    : [appointment.studentId]

  const uniquePayerIds = [...new Set(payerIds.filter(Boolean))]

  for (const userId of uniquePayerIds) {
    const user = await getUserEmailAndRole(userId)
    if (!user) continue

    const prefs = await getNotificationPrefs(userId, user.role)

    if (prefs.pushBooking) {
      await createNotification({
        id: `${input.notificationId}_${userId}`,
        userId,
        type: input.type,
        title: input.title,
        body: input.body,
        link: appointmentsPathForRole(user.role),
      })
    }

    if (user.email) {
      await sendOptionalEmail({
        to: user.email,
        subject: input.emailSubject,
        html: input.emailHtml,
      })
    }
  }
}

export async function runExpireUnpaidAppointments(): Promise<number> {
  const db = getFirestore()
  const now = Date.now()
  const snapshot = await db
    .collection('appointments')
    .where('status', '==', 'pending')
    .where('paymentStatus', '==', 'unpaid')
    .get()

  let expired = 0

  for (const docSnap of snapshot.docs) {
    if (docSnap.data()?.demoSeed === true) continue
    const appointment = mapAppointment(docSnap.id, docSnap.data())
    const dueAt = appointment.paymentDueAt
    if (!dueAt) continue
    if (new Date(dueAt).getTime() > now) continue

    await docSnap.ref.update({
      status: 'cancelled',
      cancellationReason: 'payment_timeout',
      updatedAt: FieldValue.serverTimestamp(),
    })
    expired += 1

    const when = formatWhen(appointment.scheduledAt)
    const cancelBody = `Your ${appointment.subject} booking with ${appointment.tutorName} on ${when} was cancelled because payment was not submitted within ${BOOKING_PAYMENT_DUE_HOURS} hours.`

    await notifyPayers(appointment, docSnap.id, {
      notificationId: `payment_timeout_${docSnap.id}`,
      type: 'booking_cancelled',
      title: 'Booking cancelled — payment deadline passed',
      body: cancelBody,
      emailSubject: 'TutorHire booking cancelled — payment deadline passed',
      emailHtml: `<p>${cancelBody}</p><p><a href="https://tutorhire.ph/student/appointments">View appointments</a></p>`,
    })

    const tutor = await getUserEmailAndRole(appointment.tutorId)
    if (tutor) {
      const prefs = await getNotificationPrefs(appointment.tutorId, 'tutor')
      const tutorBody = `${appointment.studentName}'s ${appointment.subject} request on ${when} was auto-cancelled after the ${BOOKING_PAYMENT_DUE_HOURS}-hour payment window.`

      if (prefs.pushBooking) {
        await createNotification({
          id: `payment_timeout_tutor_${docSnap.id}`,
          userId: appointment.tutorId,
          type: 'booking_cancelled',
          title: 'Booking auto-cancelled (no payment)',
          body: tutorBody,
          link: appointmentsPathForRole('tutor'),
        })
      }

      if (tutor.email) {
        await sendOptionalEmail({
          to: tutor.email,
          subject: 'TutorHire booking auto-cancelled',
          html: `<p>${tutorBody}</p>`,
        })
      }
    }
  }

  if (expired > 0) {
    logger.info(`Expired ${expired} unpaid appointment(s)`)
  }

  return expired
}

function isInReminderWindow(msLeft: number, targetMs: number): boolean {
  return msLeft <= targetMs && msLeft > targetMs - PAYMENT_REMINDER_WINDOW_MS
}

export async function runPaymentReminders(): Promise<number> {
  const db = getFirestore()
  const now = Date.now()
  const snapshot = await db
    .collection('appointments')
    .where('status', '==', 'pending')
    .where('paymentStatus', '==', 'unpaid')
    .get()

  let sent = 0

  for (const docSnap of snapshot.docs) {
    const appointment = mapAppointment(docSnap.id, docSnap.data())
    const dueAt = appointment.paymentDueAt
    if (!dueAt) continue

    const msLeft = new Date(dueAt).getTime() - now
    if (msLeft <= 0) continue

    const when = formatWhen(appointment.scheduledAt)
    const amountLine = `Submit GCash/Maya payment on your Appointments page to keep this booking.`

    if (isInReminderWindow(msLeft, PAYMENT_REMINDER_12H_MS)) {
      const notificationId = `payment_reminder_12h_${docSnap.id}`
      const primaryPayerId = appointment.parentId ?? appointment.studentId
      if (!(await notificationExists(`${notificationId}_${primaryPayerId}`))) {
        const body = `${appointment.subject} with ${appointment.tutorName} on ${when} — about 12 hours left to pay. ${amountLine}`
        await notifyPayers(appointment, docSnap.id, {
          notificationId,
          type: 'payment_reminder',
          title: 'Payment reminder — 12 hours left',
          body,
          emailSubject: 'TutorHire payment reminder — 12 hours left',
          emailHtml: `<p>${body}</p>`,
        })
        sent += 1
      }
    }

    if (isInReminderWindow(msLeft, PAYMENT_REMINDER_2H_MS)) {
      const notificationId = `payment_reminder_2h_${docSnap.id}`
      const primaryPayerId = appointment.parentId ?? appointment.studentId
      if (!(await notificationExists(`${notificationId}_${primaryPayerId}`))) {
        const body = `${appointment.subject} with ${appointment.tutorName} on ${when} — about 2 hours left before your booking is cancelled. ${amountLine}`
        await notifyPayers(appointment, docSnap.id, {
          notificationId,
          type: 'payment_reminder',
          title: 'Payment reminder — 2 hours left',
          body,
          emailSubject: 'TutorHire payment reminder — 2 hours left',
          emailHtml: `<p>${body}</p>`,
        })
        sent += 1
      }
    }
  }

  if (sent > 0) {
    logger.info(`Sent ${sent} payment reminder batch(es)`)
  }

  return sent
}

function supportsVideoSession(appointment: AppointmentDoc): boolean {
  return appointment.status === 'confirmed' && appointment.mode === 'online'
}

function sessionReminderWindowStart(): string {
  const start = Date.now() + (SESSION_REMINDER_MINUTES - 2) * 60 * 1000
  return new Date(start).toISOString()
}

function sessionReminderWindowEnd(): string {
  const end = Date.now() + (SESSION_REMINDER_MINUTES + 3) * 60 * 1000
  return new Date(end).toISOString()
}

export async function runSessionReminders(): Promise<number> {
  const db = getFirestore()
  const snapshot = await db
    .collection('appointments')
    .where('status', '==', 'confirmed')
    .where('scheduledAt', '>=', sessionReminderWindowStart())
    .where('scheduledAt', '<=', sessionReminderWindowEnd())
    .get()

  let sent = 0

  for (const docSnap of snapshot.docs) {
    const appointment = mapAppointment(docSnap.id, docSnap.data())
    if (!supportsVideoSession(appointment)) continue

    const notificationId = `session_${docSnap.id}`
    const minutes = Math.max(
      0,
      Math.round((new Date(appointment.scheduledAt).getTime() - Date.now()) / 60_000),
    )

    const recipients = [
      { userId: appointment.studentId, counterparty: appointment.tutorName, role: 'student' },
      { userId: appointment.tutorId, counterparty: appointment.studentName, role: 'tutor' },
    ]

    if (appointment.parentId) {
      recipients.push({
        userId: appointment.parentId,
        counterparty: appointment.tutorName,
        role: 'parent',
      })
    }

    for (const recipient of recipients) {
      const perUserId = `${notificationId}_${recipient.userId}`
      if (await notificationExists(perUserId)) continue

      const user = await getUserEmailAndRole(recipient.userId)
      if (!user) continue

      const prefs = await getNotificationPrefs(recipient.userId, user.role)

      if (!prefs.pushReminder) continue

      const body =
        minutes <= 0
          ? `${appointment.subject} with ${recipient.counterparty} is starting now.`
          : `${appointment.subject} with ${recipient.counterparty} starts in ${minutes} min.`

      const appointmentsPath = appointmentsPathForRole(user.role)
      const isParent = user.role === 'parent'
      const sessionLink = isParent
        ? appointmentsPath
        : `/session/${docSnap.id}?from=${encodeURIComponent(appointmentsPath)}`

      const created = await createNotification({
        id: perUserId,
        userId: recipient.userId,
        type: 'session_reminder',
        title: 'Upcoming online session',
        body: isParent
          ? `${body} Your child joins from their student account.`
          : body,
        link: sessionLink,
      })

      if (created && user.email) {
        const cta = isParent
          ? `<p><a href="https://tutorhire.ph${appointmentsPath}">View appointment</a></p>`
          : `<p><a href="https://tutorhire.ph/session/${docSnap.id}">Join session</a></p>`
        await sendOptionalEmail({
          to: user.email,
          subject: 'TutorHire session starting soon',
          html: `<p>${isParent ? `${body} Your child joins from their student account.` : body}</p>${cta}`,
        })
      }

      if (created) sent += 1
    }
  }

  if (sent > 0) {
    logger.info(`Sent ${sent} session reminder(s)`)
  }

  return sent
}

export async function runDoorBalanceReminders(): Promise<number> {
  const db = getFirestore()
  const snapshot = await db
    .collection('appointments')
    .where('paymentStatus', '==', 'balance_due')
    .where('mode', '==', 'home')
    .get()

  const DOOR_BALANCE_REMINDER_AFTER_MS = 60 * 60 * 1000
  let sent = 0
  const now = Date.now()

  for (const docSnap of snapshot.docs) {
    const appointment = mapAppointment(docSnap.id, docSnap.data())
    if (appointment.status !== 'confirmed' && appointment.status !== 'completed') continue

    const balanceDue = appointment.balanceDue ?? 0
    if (balanceDue <= 0) continue

    const durationMinutes = appointment.durationMinutes || 60
    const endMs =
      new Date(appointment.scheduledAt).getTime() + durationMinutes * 60 * 1000
    if (now < endMs + DOOR_BALANCE_REMINDER_AFTER_MS) continue

    const notificationId = `appt_balance_due_1h_${docSnap.id}`
    if (await notificationExists(notificationId)) continue

    const prefs = await getNotificationPrefs(appointment.tutorId, 'tutor')
    if (!prefs.pushBooking) continue

    const when = formatWhen(appointment.scheduledAt)
    const created = await createNotification({
      id: notificationId,
      userId: appointment.tutorId,
      type: 'payment_reminder',
      title: 'Confirm door balance',
      body: `Did you collect ₱${balanceDue.toLocaleString('en-PH')} from ${appointment.studentName} for ${appointment.subject} (${when})? Mark Balance received on Appointments.`,
      link: '/tutor/appointments',
    })

    if (created) sent += 1
  }

  if (sent > 0) {
    logger.info(`Sent ${sent} door-balance reminder(s)`)
  }

  return sent
}

export async function runAppointmentAutomation(): Promise<void> {
  await runExpireUnpaidAppointments()
  await runPaymentReminders()
  await runSessionReminders()
  await runDoorBalanceReminders()
}
