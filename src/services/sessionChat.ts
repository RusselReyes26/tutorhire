import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from './firebase'
import type { SessionMessage } from '@/types/sessionChat'

const MAX_TEXT_LENGTH = 2000

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapSessionMessage(id: string, data: Record<string, unknown>): SessionMessage {
  return {
    id,
    senderId: (data.senderId as string) ?? '',
    senderName: (data.senderName as string) ?? 'User',
    text: (data.text as string) ?? '',
    createdAt: toIsoString(data.createdAt),
    readBy: (data.readBy as string[]) ?? [],
  }
}

export function subscribeToSessionMessages(
  appointmentId: string,
  onData: (messages: SessionMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'appointments', appointmentId, 'sessionMessages'),
    orderBy('createdAt', 'asc'),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((docSnap) => mapSessionMessage(docSnap.id, docSnap.data())))
    },
    (error) => onError(error),
  )
}

export async function sendSessionMessage(
  appointmentId: string,
  senderId: string,
  senderName: string,
  text: string,
): Promise<void> {
  const trimmed = text.trim()
  if (!trimmed) return
  if (trimmed.length > MAX_TEXT_LENGTH) {
    throw new Error(`Message is too long (max ${MAX_TEXT_LENGTH} characters).`)
  }

  await addDoc(collection(db, 'appointments', appointmentId, 'sessionMessages'), {
    senderId,
    senderName: senderName.trim().slice(0, 80),
    text: trimmed,
    createdAt: serverTimestamp(),
    readBy: [senderId],
  })
}
