import type { AppUser } from '@/types'
import {
  describeNoShowSuspensionForOffense,
  formatSuspensionEndsAt,
  formatSuspensionRemaining,
  isSuspendedUntil,
} from '@/utils/noShowSuspension'

export function isStudentSuspended(user: AppUser | null | undefined, now = Date.now()): boolean {
  if (!user || user.role !== 'student') return false
  return isSuspendedUntil(user.suspendedUntilMs, now)
}

export function describeStudentNoShowSuspensionForOffense(offenseNumber: number): string {
  return describeNoShowSuspensionForOffense(offenseNumber, 'student')
}

export { formatSuspensionEndsAt, formatSuspensionRemaining }
