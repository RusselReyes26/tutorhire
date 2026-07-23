import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore'
import type { AppNotification } from '@/types/notification'
import type { UserRole } from '@/types'
import {
  buildDerivedNotifications,
  isDerivedNotificationId,
  type BuildNotificationsInput,
} from '@/utils/notificationBuilders'
import { settingsPathForRole } from '@/utils/reportUi'
import { db } from './firebase'

const COLLECTION = 'notifications'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapNotification(id: string, data: Record<string, unknown>): AppNotification {
  return {
    id,
    type: (data.type as AppNotification['type']) ?? 'system',
    title: (data.title as string) ?? '',
    body: (data.body as string) ?? '',
    read: data.read === true,
    createdAt: toIsoString(data.createdAt),
    link: (data.link as string | undefined) ?? undefined,
  }
}

function localCacheKey(userId: string): string {
  return `tutorhire_notifications_${userId}`
}

function readLocalCache(userId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(localCacheKey(userId))
    if (!raw) return []
    return JSON.parse(raw) as AppNotification[]
  } catch {
    return []
  }
}

function writeLocalCache(userId: string, notifications: AppNotification[]): void {
  try {
    localStorage.setItem(localCacheKey(userId), JSON.stringify(notifications))
  } catch {
    /* ignore */
  }
}

export async function listNotifications(userId: string): Promise<AppNotification[]> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('userId', '==', userId)),
  )
  const notifications = snapshot.docs
    .map((docSnap) => mapNotification(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  writeLocalCache(userId, notifications)
  return notifications
}

export function subscribeToNotifications(
  userId: string,
  onData: (notifications: AppNotification[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, COLLECTION), where('userId', '==', userId)),
    (snapshot) => {
      const notifications = snapshot.docs
        .map((docSnap) => mapNotification(docSnap.id, docSnap.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      writeLocalCache(userId, notifications)
      onData(notifications)
    },
    (error) => onError(error),
  )
}

export function messageNotificationId(conversationId: string): string {
  return `message_${conversationId}`
}

export function reportResolvedNotificationId(reportId: string): string {
  return `report_resolved_${reportId}`
}

export async function createReportResolvedNotification(input: {
  reporterId: string
  reporterRole: UserRole
  reportId: string
  status: 'resolved' | 'dismissed'
  reportedUserName: string
  isSupportTicket?: boolean
  adminNote?: string
}): Promise<void> {
  const title = input.status === 'resolved' ? 'Report resolved' : 'Report dismissed'
  const base = input.isSupportTicket
    ? input.status === 'resolved'
      ? `Your support request (${input.reportedUserName}) has been reviewed and resolved.`
      : `Your support request (${input.reportedUserName}) was reviewed and dismissed.`
    : input.status === 'resolved'
      ? `Your report about ${input.reportedUserName} has been reviewed and resolved.`
      : `Your report about ${input.reportedUserName} was reviewed and dismissed.`

  const note = input.adminNote?.trim()
  const body = note ? `${base} ${note}` : base

  await setDoc(
    doc(db, COLLECTION, reportResolvedNotificationId(input.reportId)),
    {
      userId: input.reporterId,
      type: 'report_resolved',
      reportId: input.reportId,
      title,
      body,
      read: false,
      link: settingsPathForRole(input.reporterRole),
      createdAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function createMessageReceivedNotification(input: {
  conversationId: string
  recipientId: string
  senderName: string
  text: string
}): Promise<void> {
  const preview =
    input.text.trim().length > 80
      ? `${input.text.trim().slice(0, 77)}...`
      : input.text.trim()

  await setDoc(
    doc(db, COLLECTION, messageNotificationId(input.conversationId)),
    {
      userId: input.recipientId,
      type: 'message_received',
      conversationId: input.conversationId,
      title: `New message from ${input.senderName}`,
      body: preview,
      read: false,
      link: `/messages/${input.conversationId}`,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function markMessageNotificationRead(
  userId: string,
  conversationId: string,
): Promise<void> {
  const notificationId = messageNotificationId(conversationId)
  await markNotificationReadFirestore(userId, notificationId)
}

export async function markNotificationReadFirestore(
  userId: string,
  notificationId: string,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, notificationId), { read: true })
  const cached = readLocalCache(userId).map((n) =>
    n.id === notificationId ? { ...n, read: true } : n,
  )
  writeLocalCache(userId, cached)
}

export async function markAllNotificationsReadFirestore(userId: string): Promise<void> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('userId', '==', userId), where('read', '==', false)),
  )
  if (snapshot.empty) return

  const batch = writeBatch(db)
  snapshot.docs.forEach((docSnap) => batch.update(docSnap.ref, { read: true }))
  await batch.commit()

  writeLocalCache(
    userId,
    readLocalCache(userId).map((n) => ({ ...n, read: true })),
  )
}

async function upsertNotificationDoc(
  userId: string,
  notification: AppNotification,
  existingRead: boolean | undefined,
  isNew: boolean,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, notification.id),
    {
      userId,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      read: existingRead ?? notification.read,
      link: notification.link ?? null,
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
    },
    { merge: true },
  )
}

export async function syncDerivedNotifications(
  userId: string,
  input: BuildNotificationsInput,
): Promise<AppNotification[]> {
  const existing = await listNotifications(userId)
  const existingById = new Map(existing.map((n) => [n.id, n]))
  const derived = buildDerivedNotifications(input)
  const derivedIds = new Set(derived.map((n) => n.id))

  for (const notification of derived) {
    await upsertNotificationDoc(
      userId,
      notification,
      existingById.get(notification.id)?.read,
      !existingById.has(notification.id),
    )
  }

  const stale = existing.filter((n) => isDerivedNotificationId(n.id) && !derivedIds.has(n.id))
  if (stale.length > 0) {
    const batch = writeBatch(db)
    stale.forEach((n) => batch.delete(doc(db, COLLECTION, n.id)))
    await batch.commit()
  }

  const merged = derived.map((notification) => ({
    ...notification,
    read: existingById.get(notification.id)?.read ?? false,
  }))

  writeLocalCache(userId, merged)
  return merged
}

export async function deleteNotificationsForUser(userId: string): Promise<void> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('userId', '==', userId)),
  )
  if (snapshot.empty) return

  const batch = writeBatch(db)
  snapshot.docs.forEach((docSnap) => batch.delete(docSnap.ref))
  await batch.commit()
  writeLocalCache(userId, [])
}

/** @deprecated Use syncUserNotifications instead */
export async function upsertSessionReminders(
  userId: string,
  appointments: BuildNotificationsInput['appointments'],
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
