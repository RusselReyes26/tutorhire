import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { MS_PER_DAY } from '@/constants/noShowSuspension'
import { setTutorVerified } from '@/services/admin'
import { db } from './firebase'
import { getTutorProfile } from './tutors'
import {
  describeNoShowSuspensionForOffense,
  isSuspendedUntil,
  shouldUnverifyTutorAfterNoShowSuspension,
  suspensionDaysForOffense,
} from '@/utils/noShowSuspension'

export interface ApplyNoShowSuspensionResult {
  offenseNumber: number
  suspensionDays: number
  suspendedUntilMs: number
  unverified: boolean
  summary: string
}

export async function clearExpiredTutorSuspension(tutorId: string): Promise<void> {
  const tutor = await getTutorProfile(tutorId)
  if (!tutor?.suspendedUntilMs) return
  if (isSuspendedUntil(tutor.suspendedUntilMs)) return

  await updateDoc(doc(db, 'tutors', tutorId), {
    suspendedUntilMs: null,
    updatedAt: serverTimestamp(),
  })
}

export async function applyNoShowSuspension(
  tutorId: string,
  adminId: string,
  reason: 'no_show_report' | 'report_policy' = 'no_show_report',
): Promise<ApplyNoShowSuspensionResult> {
  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Tutor not found.')

  const offenseNumber = (tutor.noShowSuspensionCount ?? 0) + 1
  const suspensionDays = suspensionDaysForOffense(offenseNumber)
  const suspendedUntilMs = Date.now() + suspensionDays * MS_PER_DAY
  const unverified = shouldUnverifyTutorAfterNoShowSuspension(offenseNumber)

  await updateDoc(doc(db, 'tutors', tutorId), {
    noShowSuspensionCount: offenseNumber,
    suspendedUntilMs,
    lastSuspensionAt: new Date().toISOString(),
    lastSuspensionBy: adminId,
    lastSuspensionReason: reason,
    updatedAt: serverTimestamp(),
  })

  if (unverified) {
    await setTutorVerified(tutorId, false)
  }

  const summary = describeNoShowSuspensionForOffense(offenseNumber, 'tutor')

  return {
    offenseNumber,
    suspensionDays,
    suspendedUntilMs,
    unverified,
    summary,
  }
}
