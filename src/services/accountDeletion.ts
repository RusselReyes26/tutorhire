import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
  type Query,
} from 'firebase/firestore'
import { db } from './firebase'
import type { UserRole } from '@/types'

const BATCH_LIMIT = 500

async function deleteQueryDocs(q: Query): Promise<void> {
  const snapshot = await getDocs(q)
  if (snapshot.empty) return

  let batch = writeBatch(db)
  let count = 0
  const batches = [batch]

  for (const docSnap of snapshot.docs) {
    batch.delete(docSnap.ref)
    count += 1
    if (count >= BATCH_LIMIT) {
      batch = writeBatch(db)
      batches.push(batch)
      count = 0
    }
  }

  await Promise.all(batches.map((b) => b.commit()))
}

async function deleteConversationMessages(conversationId: string): Promise<void> {
  const messagesSnap = await getDocs(
    collection(db, 'conversations', conversationId, 'messages'),
  )
  if (messagesSnap.empty) return

  let batch = writeBatch(db)
  let count = 0
  const batches = [batch]

  for (const messageDoc of messagesSnap.docs) {
    batch.delete(messageDoc.ref)
    count += 1
    if (count >= BATCH_LIMIT) {
      batch = writeBatch(db)
      batches.push(batch)
      count = 0
    }
  }

  await Promise.all(batches.map((b) => b.commit()))
}

async function deleteConversationsForUser(uid: string): Promise<void> {
  const snapshot = await getDocs(
    query(collection(db, 'conversations'), where('participants', 'array-contains', uid)),
  )

  for (const conversationDoc of snapshot.docs) {
    await deleteConversationMessages(conversationDoc.id)
    await deleteDoc(conversationDoc.ref)
  }
}

async function deleteDocIfExists(path: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, path, id))
  } catch {
    /* document may not exist */
  }
}

/**
 * Removes Firestore data owned by the user. Call while still authenticated, before deleteUser().
 */
export async function deleteUserFirestoreData(uid: string, role: UserRole): Promise<void> {
  await deleteConversationsForUser(uid)

  await Promise.all([
    deleteQueryDocs(query(collection(db, 'appointments'), where('studentId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'appointments'), where('tutorId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'appointments'), where('parentId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'assignments'), where('studentId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'assignments'), where('tutorId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'ratings'), where('raterId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'tutorProfileReviews'), where('studentId', '==', uid))),
    deleteQueryDocs(query(collection(db, 'tutorReviewEligibility'), where('studentId', '==', uid))),
  ])

  if (role === 'tutor') {
    await Promise.all([
      deleteQueryDocs(query(collection(db, 'tutorProfileReviews'), where('tutorId', '==', uid))),
      deleteQueryDocs(query(collection(db, 'tutorReviewEligibility'), where('tutorId', '==', uid))),
      deleteQueryDocs(query(collection(db, 'verificationApplications'), where('tutorId', '==', uid))),
    ])
    await deleteDocIfExists('tutors', uid)
  }

  if (role === 'student') {
    await deleteDocIfExists('studentSettings', uid)
    await deleteDocIfExists('students', uid)
  }

  await deleteQueryDocs(query(collection(db, 'notifications'), where('userId', '==', uid)))
  await deleteQueryDocs(query(collection(db, 'announcementReads'), where('userId', '==', uid)))

  await deleteDocIfExists('presence', uid)
  await deleteDoc(doc(db, 'users', uid))
}
