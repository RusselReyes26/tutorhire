import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '@/services/firebase'
import {
  getOrCreateConversation,
  sendMessage,
} from '@/services/messages'
import { tutorPublicProfilePath } from '@/utils/profilePaths'

export function sessionRequestNotificationId(conversationId: string): string {
  return `session_request_${conversationId}`
}

function bookingUrl(tutorId: string): string {
  const path = tutorPublicProfilePath(tutorId)
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`
  }
  return path
}

function sessionRequestMessage(input: {
  tutorName: string
  studentName: string
  tutorId: string
}): string {
  return [
    `Hi ${input.studentName},`,
    '',
    `${input.tutorName} sent a request for a tutoring session with you.`,
    '',
    `Book a session here: ${bookingUrl(input.tutorId)}`,
  ].join('\n')
}

/** Tutor asks an existing student to book another session (message + notification). */
export async function requestSessionWithStudent(input: {
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
}): Promise<{ conversationId: string }> {
  const conversationId = await getOrCreateConversation(
    input.tutorId,
    input.tutorName,
    'tutor',
    input.studentId,
    input.studentName,
    'student',
  )

  const text = sessionRequestMessage({
    tutorName: input.tutorName,
    studentName: input.studentName,
    tutorId: input.tutorId,
  })

  await sendMessage(conversationId, input.tutorId, text)

  await setDoc(
    doc(db, 'notifications', sessionRequestNotificationId(conversationId)),
    {
      userId: input.studentId,
      type: 'session_request',
      conversationId,
      title: 'Session request',
      body: `${input.tutorName} requested a tutoring session. Open their profile to book.`,
      read: false,
      link: tutorPublicProfilePath(input.tutorId),
      createdAt: serverTimestamp(),
    },
    { merge: true },
  ).catch(() => {
    /* message already delivered; notification is best-effort */
  })

  return { conversationId }
}
