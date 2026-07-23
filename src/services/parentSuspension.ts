import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { MS_PER_DAY } from '@/constants/noShowSuspension'
import { db } from './firebase'
import { getUserProfile } from './users'
import { describeParentSuspensionForOffense, isParentSuspended } from '@/utils/accountDiscipline'
import { isSuspendedUntil, suspensionDaysForOffense } from '@/utils/noShowSuspension'
import type { SuspensionReason } from '@/types/suspension'

export interface ApplyParentSuspensionResult {
  offenseNumber: number
  suspensionDays: number
  suspendedUntilMs: number
  summary: string
}

export async function clearExpiredParentSuspension(parentId: string): Promise<void> {
  const user = await getUserProfile(parentId)
  if (!user?.suspendedUntilMs) return
  if (isParentSuspended(user)) return

  await updateDoc(doc(db, 'users', parentId), {
    suspendedUntilMs: null,
    updatedAt: serverTimestamp(),
  })
}

export async function applyParentPolicySuspension(
  parentId: string,
  adminId: string,
  reason: SuspensionReason,
): Promise<ApplyParentSuspensionResult> {
  const user = await getUserProfile(parentId)
  if (!user) throw new Error('Parent not found.')
  if (user.role !== 'parent') throw new Error('Suspension only applies to parent accounts.')

  const offenseNumber = (user.noShowSuspensionCount ?? 0) + 1
  const suspensionDays = suspensionDaysForOffense(offenseNumber)
  const suspendedUntilMs = Date.now() + suspensionDays * MS_PER_DAY

  await updateDoc(doc(db, 'users', parentId), {
    noShowSuspensionCount: offenseNumber,
    suspendedUntilMs,
    lastSuspensionAt: new Date().toISOString(),
    lastSuspensionBy: adminId,
    lastSuspensionReason: reason,
    updatedAt: serverTimestamp(),
  })

  return {
    offenseNumber,
    suspensionDays,
    suspendedUntilMs,
    summary: describeParentSuspensionForOffense(offenseNumber),
  }
}

export async function getParentSuspensionStatus(parentId: string): Promise<{
  suspended: boolean
  suspendedUntilMs: number | null
  reason: string | null
}> {
  const user = await getUserProfile(parentId)
  if (!user || !isSuspendedUntil(user.suspendedUntilMs)) {
    return { suspended: false, suspendedUntilMs: null, reason: null }
  }

  return {
    suspended: true,
    suspendedUntilMs: user.suspendedUntilMs ?? null,
    reason:
      'Your parent account is temporarily restricted. You cannot book sessions for linked children until the restriction ends.',
  }
}
