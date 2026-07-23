import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { MS_PER_DAY } from '@/constants/noShowSuspension'
import { setTutorVerified } from '@/services/admin'
import { db } from './firebase'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import {
  isSuspendedUntil,
  shouldUnverifyTutorAfterNoShowSuspension,
} from '@/utils/noShowSuspension'

export const ADMIN_SUSPENSION_DAY_OPTIONS = [3, 7, 14] as const
export type AdminSuspensionDays = (typeof ADMIN_SUSPENSION_DAY_OPTIONS)[number]

export interface ApplyAdminSuspensionInput {
  days: AdminSuspensionDays
  note?: string
}

export async function applyAdminAccountSuspension(
  user: AppUser,
  tutor: TutorProfile | undefined,
  adminId: string,
  input: ApplyAdminSuspensionInput,
): Promise<{ suspendedUntilMs: number; summary: string }> {
  if (user.role !== 'student' && user.role !== 'tutor' && user.role !== 'parent') {
    throw new Error('Only student, tutor, and parent accounts can be suspended.')
  }

  const note = input.note?.trim() ?? ''
  const suspendedUntilMs = Date.now() + input.days * MS_PER_DAY
  const startedAt = new Date().toISOString()

  if (user.role === 'tutor') {
    const offenseNumber = (tutor?.noShowSuspensionCount ?? 0) + 1
    const unverified = shouldUnverifyTutorAfterNoShowSuspension(offenseNumber)

    await updateDoc(doc(db, 'tutors', user.uid), {
      noShowSuspensionCount: offenseNumber,
      suspendedUntilMs,
      lastSuspensionAt: startedAt,
      lastSuspensionBy: adminId,
      lastSuspensionReason: 'admin_manual',
      lastSuspensionNote: note || null,
      updatedAt: serverTimestamp(),
    })

    if (unverified) {
      await setTutorVerified(user.uid, false)
    }

    return {
      suspendedUntilMs,
      summary: `${user.displayName} suspended for ${input.days} days${unverified ? ' and unverified' : ''}.`,
    }
  }

  const offenseNumber = (user.noShowSuspensionCount ?? 0) + 1

  await updateDoc(doc(db, 'users', user.uid), {
    noShowSuspensionCount: offenseNumber,
    suspendedUntilMs,
    lastSuspensionAt: startedAt,
    lastSuspensionBy: adminId,
    lastSuspensionReason: 'admin_manual',
    lastSuspensionNote: note || null,
    updatedAt: serverTimestamp(),
  })

  const parentSummary =
    user.role === 'parent'
      ? `${user.displayName} cannot book for linked children for ${input.days} days.`
      : `${user.displayName} cannot book sessions for ${input.days} days.`

  return {
    suspendedUntilMs,
    summary: parentSummary,
  }
}

export async function liftAccountSuspension(
  user: AppUser,
  tutor?: TutorProfile,
): Promise<void> {
  if (user.role === 'tutor' && tutor?.suspendedUntilMs && isSuspendedUntil(tutor.suspendedUntilMs)) {
    await updateDoc(doc(db, 'tutors', user.uid), {
      suspendedUntilMs: null,
      updatedAt: serverTimestamp(),
    })
  }

  if (user.suspendedUntilMs && isSuspendedUntil(user.suspendedUntilMs)) {
    await updateDoc(doc(db, 'users', user.uid), {
      suspendedUntilMs: null,
      updatedAt: serverTimestamp(),
    })
  }
}
