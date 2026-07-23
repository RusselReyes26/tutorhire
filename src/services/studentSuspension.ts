import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { MS_PER_DAY } from '@/constants/noShowSuspension'
import { db } from './firebase'
import { getUserProfile } from './users'
import {
  describeStudentNoShowSuspensionForOffense,
  isStudentSuspended,
} from '@/utils/studentSuspension'
import { isSuspendedUntil, suspensionDaysForOffense } from '@/utils/noShowSuspension'

export interface ApplyStudentNoShowSuspensionResult {
  offenseNumber: number
  suspensionDays: number
  suspendedUntilMs: number
  summary: string
}

export async function clearExpiredStudentSuspension(studentId: string): Promise<void> {
  const user = await getUserProfile(studentId)
  if (!user?.suspendedUntilMs) return
  if (isStudentSuspended(user)) return

  await updateDoc(doc(db, 'users', studentId), {
    suspendedUntilMs: null,
    updatedAt: serverTimestamp(),
  })
}

export async function applyStudentNoShowSuspension(
  studentId: string,
  adminId: string,
  reason: 'no_show_report' | 'report_policy' = 'no_show_report',
): Promise<ApplyStudentNoShowSuspensionResult> {
  const user = await getUserProfile(studentId)
  if (!user) throw new Error('Student not found.')
  if (user.role !== 'student') throw new Error('Suspension only applies to student accounts.')

  const offenseNumber = (user.noShowSuspensionCount ?? 0) + 1
  const suspensionDays = suspensionDaysForOffense(offenseNumber)
  const suspendedUntilMs = Date.now() + suspensionDays * MS_PER_DAY

  await updateDoc(doc(db, 'users', studentId), {
    noShowSuspensionCount: offenseNumber,
    suspendedUntilMs,
    lastSuspensionAt: new Date().toISOString(),
    lastSuspensionBy: adminId,
    lastSuspensionReason: reason,
    updatedAt: serverTimestamp(),
  })

  const summary = describeStudentNoShowSuspensionForOffense(offenseNumber)

  return {
    offenseNumber,
    suspensionDays,
    suspendedUntilMs,
    summary,
  }
}

export async function getStudentSuspensionStatus(studentId: string): Promise<{
  suspended: boolean
  suspendedUntilMs: number | null
  reason: string | null
}> {
  const user = await getUserProfile(studentId)
  if (!user || !isSuspendedUntil(user.suspendedUntilMs)) {
    return { suspended: false, suspendedUntilMs: null, reason: null }
  }

  return {
    suspended: true,
    suspendedUntilMs: user.suspendedUntilMs ?? null,
    reason: `You cannot book new sessions during a no-show suspension. Try again after the ban ends.`,
  }
}
