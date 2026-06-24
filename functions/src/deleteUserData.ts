import { getFirestore } from 'firebase-admin/firestore'

const BATCH_LIMIT = 500

async function deleteQueryDocs(q: FirebaseFirestore.Query): Promise<void> {
  const snapshot = await q.get()
  if (snapshot.empty) return

  let batch = getFirestore().batch()
  let count = 0
  const commits: Promise<FirebaseFirestore.WriteResult[]>[] = []

  for (const docSnap of snapshot.docs) {
    batch.delete(docSnap.ref)
    count += 1
    if (count >= BATCH_LIMIT) {
      commits.push(batch.commit())
      batch = getFirestore().batch()
      count = 0
    }
  }

  if (count > 0) {
    commits.push(batch.commit())
  }

  await Promise.all(commits)
}

async function deleteConversationMessages(conversationId: string): Promise<void> {
  const db = getFirestore()
  const messagesSnap = await db.collection('conversations').doc(conversationId).collection('messages').get()
  if (messagesSnap.empty) return

  let batch = db.batch()
  let count = 0
  const commits: Promise<FirebaseFirestore.WriteResult[]>[] = []

  for (const messageDoc of messagesSnap.docs) {
    batch.delete(messageDoc.ref)
    count += 1
    if (count >= BATCH_LIMIT) {
      commits.push(batch.commit())
      batch = db.batch()
      count = 0
    }
  }

  if (count > 0) {
    commits.push(batch.commit())
  }

  await Promise.all(commits)
}

async function deleteConversationsForUser(uid: string): Promise<void> {
  const db = getFirestore()
  const snapshot = await db.collection('conversations').where('participants', 'array-contains', uid).get()

  for (const conversationDoc of snapshot.docs) {
    await deleteConversationMessages(conversationDoc.id)
    await conversationDoc.ref.delete()
  }
}

async function deleteDocIfExists(path: string, id: string): Promise<void> {
  const ref = getFirestore().doc(`${path}/${id}`)
  const snap = await ref.get()
  if (snap.exists) {
    await ref.delete()
  }
}

/** Removes Firestore data owned by the user. Mirrors client-side accountDeletion.ts. */
export async function deleteUserFirestoreData(
  uid: string,
  role: 'student' | 'parent' | 'tutor',
): Promise<void> {
  const db = getFirestore()

  await deleteConversationsForUser(uid)

  await Promise.all([
    deleteQueryDocs(db.collection('appointments').where('studentId', '==', uid)),
    deleteQueryDocs(db.collection('appointments').where('tutorId', '==', uid)),
    deleteQueryDocs(db.collection('appointments').where('parentId', '==', uid)),
    deleteQueryDocs(db.collection('assignments').where('studentId', '==', uid)),
    deleteQueryDocs(db.collection('assignments').where('tutorId', '==', uid)),
    deleteQueryDocs(db.collection('ratings').where('raterId', '==', uid)),
    deleteQueryDocs(db.collection('tutorProfileReviews').where('studentId', '==', uid)),
    deleteQueryDocs(db.collection('tutorReviewEligibility').where('studentId', '==', uid)),
  ])

  if (role === 'tutor') {
    await Promise.all([
      deleteQueryDocs(db.collection('tutorProfileReviews').where('tutorId', '==', uid)),
      deleteQueryDocs(db.collection('tutorReviewEligibility').where('tutorId', '==', uid)),
      deleteQueryDocs(db.collection('verificationApplications').where('tutorId', '==', uid)),
    ])
    await deleteDocIfExists('tutors', uid)
  }

  if (role === 'student') {
    await deleteDocIfExists('studentSettings', uid)
    await deleteDocIfExists('students', uid)
  }

  await deleteQueryDocs(db.collection('notifications').where('userId', '==', uid))
  await deleteQueryDocs(db.collection('announcementReads').where('userId', '==', uid))
  await deleteDocIfExists('presence', uid)
  await db.doc(`users/${uid}`).delete()
}
