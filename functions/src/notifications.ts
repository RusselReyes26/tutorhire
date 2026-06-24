import { FieldValue, getFirestore } from 'firebase-admin/firestore'

export type AutomationNotificationType =
  | 'payment_reminder'
  | 'booking_cancelled'
  | 'session_reminder'

export interface CreateNotificationInput {
  id: string
  userId: string
  type: AutomationNotificationType
  title: string
  body: string
  link?: string
}

export async function notificationExists(notificationId: string): Promise<boolean> {
  const snap = await getFirestore().doc(`notifications/${notificationId}`).get()
  return snap.exists
}

export async function createNotification(input: CreateNotificationInput): Promise<boolean> {
  const ref = getFirestore().doc(`notifications/${input.id}`)
  const existing = await ref.get()
  if (existing.exists) {
    return false
  }

  await ref.set({
    userId: input.userId,
    type: input.type,
    title: input.title,
    body: input.body,
    read: false,
    link: input.link ?? null,
    createdAt: FieldValue.serverTimestamp(),
  })

  return true
}
