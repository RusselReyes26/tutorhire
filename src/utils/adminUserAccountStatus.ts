import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { isAccountPermanentlyBanned } from '@/utils/accountDiscipline'
import { isSuspendedUntil } from '@/utils/noShowSuspension'

export type AdminUserAccountStatus = 'active' | 'inactive' | 'suspended' | 'banned'

export const INACTIVE_LOGIN_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000

export function isAdminUserSuspended(
  user: AppUser,
  tutorSuspendedUntilMs?: number | null,
  now = Date.now(),
): boolean {
  if (isSuspendedUntil(user.suspendedUntilMs, now)) return true
  if (user.role === 'tutor' && isSuspendedUntil(tutorSuspendedUntilMs, now)) return true
  return false
}

export function getAdminUserAccountStatus(
  user: AppUser,
  tutor?: TutorProfile | null,
  now = Date.now(),
): AdminUserAccountStatus {
  if (isAccountPermanentlyBanned(user, tutor)) return 'banned'
  if (isAdminUserSuspended(user, tutor?.suspendedUntilMs, now)) return 'suspended'

  const lastActivityIso = user.lastLoginAt ?? user.createdAt
  if (!lastActivityIso) return 'active'

  const lastActivityMs = new Date(lastActivityIso).getTime()
  if (Number.isNaN(lastActivityMs)) return 'active'
  if (now - lastActivityMs > INACTIVE_LOGIN_THRESHOLD_MS) return 'inactive'

  return 'active'
}

export function formatAdminUserAccountStatus(status: AdminUserAccountStatus): {
  label: string
  tone: 'active' | 'inactive' | 'suspended' | 'banned'
} {
  switch (status) {
    case 'banned':
      return { label: 'Banned', tone: 'banned' }
    case 'suspended':
      return { label: 'Suspended', tone: 'suspended' }
    case 'inactive':
      return { label: 'Inactive', tone: 'inactive' }
    default:
      return { label: 'Active', tone: 'active' }
  }
}
