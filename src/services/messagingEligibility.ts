import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getConversationId } from '@/services/messages'
import { db } from './firebase'

const COLLECTION = 'messagingEligibility'

export interface MessagingEligibility {
  id: string
  participants: [string, string]
  participantLow: string
  participantHigh: string
  appointmentId: string
}

function sortedParticipants(uidA: string, uidB: string): [string, string] {
  return uidA < uidB ? [uidA, uidB] : [uidB, uidA]
}

export async function grantMessagingEligibility(
  uidA: string,
  uidB: string,
  appointmentId: string,
): Promise<void> {
  const [participantLow, participantHigh] = sortedParticipants(uidA, uidB)
  const id = getConversationId(uidA, uidB)

  await setDoc(
    doc(db, COLLECTION, id),
    {
      participants: [participantLow, participantHigh],
      participantLow,
      participantHigh,
      appointmentId,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function hasMessagingEligibility(uidA: string, uidB: string): Promise<boolean> {
  try {
    const snapshot = await getDoc(doc(db, COLLECTION, getConversationId(uidA, uidB)))
    return snapshot.exists()
  } catch {
    return false
  }
}
