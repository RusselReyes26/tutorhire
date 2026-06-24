import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { getStudentSettings } from './studentSettings'
import type { SubmitTutorProfileReviewInput, TutorProfileReview } from '@/types/tutorProfileReview'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

export function tutorProfileReviewDocId(tutorId: string, studentId: string): string {
  return `${tutorId}_${studentId}`
}

function mapReview(id: string, data: Record<string, unknown>): TutorProfileReview {
  return {
    id,
    tutorId: (data.tutorId as string) ?? '',
    tutorName: (data.tutorName as string) ?? '',
    studentId: (data.studentId as string) ?? '',
    studentName: (data.studentName as string) ?? '',
    studentGrade: (data.studentGrade as string) ?? '',
    showStudentIdentity:
      typeof data.showStudentIdentity === 'boolean' ? data.showStudentIdentity : true,
    rating: Number(data.rating) || 0,
    comment: (data.comment as string) ?? '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  }
}

export async function grantTutorReviewEligibility(
  tutorId: string,
  studentId: string,
): Promise<void> {
  const id = tutorProfileReviewDocId(tutorId, studentId)
  await setDoc(
    doc(db, 'tutorReviewEligibility', id),
    {
      tutorId,
      studentId,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function isEligibleToReviewTutor(
  tutorId: string,
  studentId: string,
): Promise<boolean> {
  const snapshot = await getDoc(
    doc(db, 'tutorReviewEligibility', tutorProfileReviewDocId(tutorId, studentId)),
  )
  return snapshot.exists()
}

export async function getTutorProfileReview(
  tutorId: string,
  studentId: string,
): Promise<TutorProfileReview | null> {
  const snapshot = await getDoc(
    doc(db, 'tutorProfileReviews', tutorProfileReviewDocId(tutorId, studentId)),
  )
  if (!snapshot.exists()) return null
  return mapReview(snapshot.id, snapshot.data())
}

export async function listTutorProfileReviews(tutorId: string): Promise<TutorProfileReview[]> {
  const snapshot = await getDocs(
    query(collection(db, 'tutorProfileReviews'), where('tutorId', '==', tutorId)),
  )
  return snapshot.docs
    .map((docSnap) => mapReview(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

export async function syncStudentReviewIdentity(
  studentId: string,
  showIdentity: boolean,
  studentName: string,
  studentGrade: string,
): Promise<void> {
  const snapshot = await getDocs(
    query(collection(db, 'tutorProfileReviews'), where('studentId', '==', studentId)),
  )
  if (snapshot.empty) return

  const batch = writeBatch(db)
  for (const docSnap of snapshot.docs) {
    const data = docSnap.data()
    const storedName = (data._studentName as string | undefined) ?? studentName
    const storedGrade = (data._studentGrade as string | undefined) ?? studentGrade

    batch.update(docSnap.ref, {
      showStudentIdentity: showIdentity,
      _studentName: storedName,
      _studentGrade: storedGrade,
      studentName: showIdentity ? storedName : 'Anonymous Student',
      studentGrade: showIdentity ? storedGrade : 'Student',
      updatedAt: serverTimestamp(),
    })
  }
  await batch.commit()
}

export async function submitTutorProfileReview(
  input: SubmitTutorProfileReviewInput,
): Promise<TutorProfileReview> {
  if (input.rating < 1 || input.rating > 5) {
    throw new Error('Rating must be between 1 and 5 stars.')
  }

  const settings = await getStudentSettings(input.studentId).catch(() => null)
  const showIdentity = settings?.showRatings ?? true
  const displayName = showIdentity ? input.studentName : 'Anonymous Student'
  const displayGrade = showIdentity ? input.studentGrade : 'Student'

  const reviewId = tutorProfileReviewDocId(input.tutorId, input.studentId)
  const reviewRef = doc(db, 'tutorProfileReviews', reviewId)
  const tutorRef = doc(db, 'tutors', input.tutorId)
  const comment = input.comment?.trim() ?? ''

  await runTransaction(db, async (transaction) => {
    const existingSnap = await transaction.get(reviewRef)
    const tutorSnap = await transaction.get(tutorRef)
    const currentCount = Number(tutorSnap.data()?.ratingCount) || 0
    const currentAvg = Number(tutorSnap.data()?.averageRating) || 0

    const payload = {
      tutorId: input.tutorId,
      tutorName: input.tutorName,
      studentId: input.studentId,
      studentName: displayName,
      studentGrade: displayGrade,
      showStudentIdentity: showIdentity,
      _studentName: input.studentName,
      _studentGrade: input.studentGrade,
      rating: input.rating,
      comment,
      updatedAt: serverTimestamp(),
    }

    if (existingSnap.exists()) {
      const oldRating = Number(existingSnap.data()?.rating) || 0
      const newAvg =
        currentCount > 0
          ? (currentAvg * currentCount - oldRating + input.rating) / currentCount
          : input.rating

      transaction.update(reviewRef, payload)

      if (tutorSnap.exists()) {
        transaction.update(tutorRef, {
          averageRating: Math.round(newAvg * 10) / 10,
          updatedAt: serverTimestamp(),
          _lastProfileReviewId: reviewId,
        })
      }
    } else {
      const newCount = currentCount + 1
      const newAvg = (currentAvg * currentCount + input.rating) / newCount

      transaction.set(reviewRef, {
        ...payload,
        createdAt: serverTimestamp(),
      })

      if (tutorSnap.exists()) {
        transaction.update(tutorRef, {
          averageRating: Math.round(newAvg * 10) / 10,
          ratingCount: newCount,
          updatedAt: serverTimestamp(),
          _lastProfileReviewId: reviewId,
        })
      }
    }
  })

  const saved = await getTutorProfileReview(input.tutorId, input.studentId)
  if (!saved) throw new Error('Failed to save review.')
  return saved
}
