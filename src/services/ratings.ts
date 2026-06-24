import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type { SubmitRatingInput, TutorRating } from '@/types/rating'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function ratingDocId(appointmentId: string, raterId: string): string {
  return `${appointmentId}_${raterId}`
}

function mapRating(id: string, data: Record<string, unknown>): TutorRating {
  return {
    id,
    appointmentId: (data.appointmentId as string) ?? '',
    tutorId: (data.tutorId as string) ?? '',
    tutorName: (data.tutorName as string) ?? '',
    raterId: (data.raterId as string) ?? '',
    raterName: (data.raterName as string) ?? '',
    raterRole: (data.raterRole as TutorRating['raterRole']) ?? 'student',
    rating: Number(data.rating) || 0,
    comment: (data.comment as string) ?? '',
    createdAt: toIsoString(data.createdAt),
  }
}

export async function getRatingForAppointment(
  appointmentId: string,
  raterId: string,
): Promise<TutorRating | null> {
  const snapshot = await getDoc(doc(db, 'ratings', ratingDocId(appointmentId, raterId)))
  if (!snapshot.exists()) return null
  return mapRating(snapshot.id, snapshot.data())
}

export async function listRatingsByRater(raterId: string): Promise<TutorRating[]> {
  const snapshot = await getDocs(
    query(collection(db, 'ratings'), where('raterId', '==', raterId)),
  )
  return snapshot.docs.map((docSnap) => mapRating(docSnap.id, docSnap.data()))
}

export async function getRatingForAppointmentSession(
  appointmentId: string,
): Promise<TutorRating | null> {
  const snapshot = await getDocs(
    query(collection(db, 'ratings'), where('appointmentId', '==', appointmentId)),
  )
  if (snapshot.empty) return null
  return mapRating(snapshot.docs[0].id, snapshot.docs[0].data())
}

export async function getRatingsForAppointments(
  appointmentIds: string[],
): Promise<Record<string, TutorRating>> {
  const uniqueIds = [...new Set(appointmentIds)]
  if (uniqueIds.length === 0) return {}

  const entries = await Promise.all(
    uniqueIds.map(async (appointmentId) => {
      const rating = await getRatingForAppointmentSession(appointmentId)
      return rating ? ([appointmentId, rating] as const) : null
    }),
  )

  return Object.fromEntries(entries.filter((entry): entry is [string, TutorRating] => entry !== null))
}

export async function submitTutorRating(input: SubmitRatingInput): Promise<void> {
  if (input.rating < 1 || input.rating > 5) {
    throw new Error('Rating must be between 1 and 5 stars.')
  }

  const ratingId = ratingDocId(input.appointmentId, input.raterId)
  const ratingRef = doc(db, 'ratings', ratingId)

  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(ratingRef)
    if (existing.exists()) {
      throw new Error('You have already rated this session.')
    }

    transaction.set(ratingRef, {
      appointmentId: input.appointmentId,
      tutorId: input.tutorId,
      tutorName: input.tutorName,
      raterId: input.raterId,
      raterName: input.raterName,
      raterRole: input.raterRole,
      rating: input.rating,
      comment: input.comment?.trim() ?? '',
      createdAt: serverTimestamp(),
    })
  })
}
