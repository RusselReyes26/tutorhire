import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { isSuspendedUntil } from '@/utils/noShowSuspension'

export function isAccountPermanentlyBanned(
  user: AppUser | null | undefined,
  tutor?: TutorProfile | null,
): boolean {
  if (user?.permanentlyBanned) return true
  if (user?.role === 'tutor' && tutor?.permanentlyBanned) return true
  return false
}

export function isParentSuspended(user: AppUser | null | undefined, now = Date.now()): boolean {
  if (!user || user.role !== 'parent') return false
  return isSuspendedUntil(user.suspendedUntilMs, now)
}

export function isUserTemporarilySuspended(
  user: AppUser,
  tutor?: TutorProfile,
  now = Date.now(),
): boolean {
  if (isSuspendedUntil(user.suspendedUntilMs, now)) return true
  if (user.role === 'tutor' && isSuspendedUntil(tutor?.suspendedUntilMs, now)) return true
  if (user.role === 'parent' && isSuspendedUntil(user.suspendedUntilMs, now)) return true
  return false
}

export function describeParentSuspensionForOffense(offenseNumber: number): string {
  const days = offenseNumber <= 1 ? 3 : offenseNumber === 2 ? 7 : 14
  return `${days}-day parent account restriction (offense #${offenseNumber})`
}
