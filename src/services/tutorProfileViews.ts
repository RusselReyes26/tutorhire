import { doc, increment, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export async function incrementTutorProfileView(tutorId: string, viewerId: string): Promise<void> {
  if (!tutorId || viewerId === tutorId) return
  try {
    await updateDoc(doc(db, 'tutors', tutorId), {
      profileViewCount: increment(1),
    })
  } catch {
    /* view counts are best-effort */
  }
}
