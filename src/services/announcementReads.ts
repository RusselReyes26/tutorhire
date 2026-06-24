import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'

const COLLECTION = 'announcementReads'

function readDocId(userId: string, announcementId: string): string {
  return `${userId}_${announcementId}`
}

export async function listReadAnnouncementIds(userId: string): Promise<Set<string>> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('userId', '==', userId)),
  )
  return new Set(
    snapshot.docs
      .map((docSnap) => docSnap.data().announcementId as string | undefined)
      .filter((id): id is string => typeof id === 'string' && id.length > 0),
  )
}

export async function markAnnouncementRead(
  userId: string,
  announcementId: string,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, readDocId(userId, announcementId)),
    {
      userId,
      announcementId,
      readAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function markAnnouncementsRead(
  userId: string,
  announcementIds: string[],
): Promise<void> {
  const unique = [...new Set(announcementIds.filter(Boolean))]
  if (unique.length === 0) return

  const batch = writeBatch(db)
  for (const announcementId of unique) {
    batch.set(
      doc(db, COLLECTION, readDocId(userId, announcementId)),
      {
        userId,
        announcementId,
        readAt: serverTimestamp(),
      },
      { merge: true },
    )
  }
  await batch.commit()
}
