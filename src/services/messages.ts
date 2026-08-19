import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  getDocs,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from './firebase'
import { createMessageReceivedNotification, markMessageNotificationRead } from './notificationsFirestore'
import {
  appointmentUnlocksMessaging,
  getSharedAppointmentId,
} from './appointments'
import { grantMessagingEligibility, hasMessagingEligibility } from './messagingEligibility'
import type { Conversation, Message } from '@/types/message'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

export function getConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_')
}

function mapConversation(id: string, data: Record<string, unknown>): Conversation {
  return {
    id,
    participants: (data.participants as string[]) ?? [],
    participantData: (data.participantData as Conversation['participantData']) ?? {},
    lastMessage: (data.lastMessage as string) ?? '',
    lastMessageAt: toIsoString(data.lastMessageAt),
    updatedAt: toIsoString(data.updatedAt),
  }
}

function mapMessage(id: string, data: Record<string, unknown>): Message {
  return {
    id,
    senderId: (data.senderId as string) ?? '',
    text: (data.text as string) ?? '',
    createdAt: toIsoString(data.createdAt),
    readBy: (data.readBy as string[]) ?? [],
  }
}

export function getOtherParticipant(
  conversation: Conversation,
  currentUid: string,
): { uid: string; name: string; role: string } | null {
  const otherUid = conversation.participants.find((uid) => uid !== currentUid)
  if (!otherUid) return null
  const info = conversation.participantData[otherUid]
  return {
    uid: otherUid,
    name: info?.name ?? 'User',
    role: info?.role ?? '',
  }
}

export async function getOrCreateConversation(
  currentUid: string,
  currentName: string,
  currentRole: string,
  otherUid: string,
  otherName: string,
  otherRole: string,
  options?: { appointmentId?: string },
): Promise<string> {
  const conversationId = getConversationId(currentUid, otherUid)
  const ref = doc(db, 'conversations', conversationId)

  let exists = false
  try {
    const snapshot = await getDoc(ref)
    exists = snapshot.exists()
  } catch {
    // Older rules denied get on missing docs; treat as not created yet.
  }

  if (!exists) {
    let eligible = await hasMessagingEligibility(currentUid, otherUid)
    if (!eligible) {
      let appointmentId: string | null = null
      if (
        options?.appointmentId &&
        (await appointmentUnlocksMessaging(options.appointmentId, currentUid, otherUid))
      ) {
        appointmentId = options.appointmentId
      } else {
        appointmentId = await getSharedAppointmentId(currentUid, otherUid)
      }

      if (!appointmentId) {
        throw new Error(
          'Send a booking request before messaging. Use Book a session on the tutor profile first.',
        )
      }

      await grantMessagingEligibility(currentUid, otherUid, appointmentId)
      eligible = await hasMessagingEligibility(currentUid, otherUid)
    }

    if (!eligible) {
      throw new Error(
        'Messaging is not unlocked for this booking yet. Refresh the page, then try Message tutor again.',
      )
    }

    await setDoc(ref, {
      participants: [currentUid, otherUid],
      participantData: {
        [currentUid]: { name: currentName, role: currentRole },
        [otherUid]: { name: otherName, role: otherRole },
      },
      lastMessage: '',
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  return conversationId
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  text: string,
): Promise<void> {
  const trimmed = text.trim()
  if (!trimmed) return

  await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
    senderId,
    text: trimmed,
    createdAt: serverTimestamp(),
    readBy: [senderId],
  })

  const conversationRef = doc(db, 'conversations', conversationId)
  const conversationSnap = await getDoc(conversationRef)
  const conversation = conversationSnap.exists()
    ? mapConversation(conversationId, conversationSnap.data())
    : null

  await updateDoc(conversationRef, {
    lastMessage: trimmed,
    lastMessageAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  if (conversation) {
    const recipientId = conversation.participants.find((uid) => uid !== senderId)
    const senderName = conversation.participantData[senderId]?.name ?? 'User'
    if (recipientId) {
      await createMessageReceivedNotification({
        conversationId,
        recipientId,
        senderName,
        text: trimmed,
      }).catch(() => {
        /* notification is best-effort; sync will catch up */
      })
    }
  }
}

export function subscribeToConversations(
  userId: string,
  onData: (conversations: Conversation[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'conversations'),
    where('participants', 'array-contains', userId),
    orderBy('updatedAt', 'desc'),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const conversations = snapshot.docs.map((docSnap) =>
        mapConversation(docSnap.id, docSnap.data()),
      )
      onData(conversations)
    },
    (error) => onError(error),
  )
}

export function subscribeToMessages(
  conversationId: string,
  onData: (messages: Message[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs.map((docSnap) =>
        mapMessage(docSnap.id, docSnap.data()),
      )
      onData(messages)
    },
    (error) => onError(error),
  )
}

export async function markMessagesAsRead(
  conversationId: string,
  userId: string,
): Promise<void> {
  const snapshot = await getDocs(
    collection(db, 'conversations', conversationId, 'messages'),
  )

  const updates = snapshot.docs
    .filter((docSnap) => {
      const data = docSnap.data()
      const readBy = (data.readBy as string[]) ?? []
      return data.senderId !== userId && !readBy.includes(userId)
    })
    .map((docSnap) => {
      const readBy = (docSnap.data().readBy as string[]) ?? []
      return updateDoc(docSnap.ref, { readBy: [...readBy, userId] })
    })

  await Promise.all(updates)

  await markMessageNotificationRead(userId, conversationId).catch(() => {
    /* best-effort */
  })
}

export function countUnread(messages: Message[], userId: string): number {
  return messages.filter(
    (msg) => msg.senderId !== userId && !msg.readBy.includes(userId),
  ).length
}

function truncatePreview(text: string, max = 80): string {
  const trimmed = text.trim()
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max - 3)}...`
}

export async function listConversationsForUser(userId: string): Promise<Conversation[]> {
  const snapshot = await getDocs(
    query(collection(db, 'conversations'), where('participants', 'array-contains', userId)),
  )
  return snapshot.docs.map((docSnap) => mapConversation(docSnap.id, docSnap.data()))
}

export async function getUnreadMessageSummaries(
  userId: string,
  conversations: Conversation[],
): Promise<
  Array<{
    conversationId: string
    otherName: string
    preview: string
    createdAt: string
  }>
> {
  const summaries = await Promise.all(
    conversations.map(async (conversation) => {
      const snapshot = await getDocs(
        collection(db, 'conversations', conversation.id, 'messages'),
      )
      const messages = snapshot.docs.map((docSnap) =>
        mapMessage(docSnap.id, docSnap.data()),
      )
      const unread = messages.filter(
        (msg) => msg.senderId !== userId && !msg.readBy.includes(userId),
      )
      if (unread.length === 0) return null

      const latest = unread.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0]!
      const other = getOtherParticipant(conversation, userId)

      return {
        conversationId: conversation.id,
        otherName: other?.name ?? 'User',
        preview: truncatePreview(latest.text),
        createdAt: latest.createdAt,
      }
    }),
  )

  return summaries.filter((summary): summary is NonNullable<typeof summary> => summary !== null)
}
