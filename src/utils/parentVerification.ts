import type { AppUser } from '@/types'
import type { ParentVerificationApplication } from '@/types/parentVerification'
import type { VerificationStatus } from '@/types/verification'

export function isParentVerified(user: Pick<AppUser, 'role' | 'parentVerificationStatus'>): boolean {
  return user.role === 'parent' && user.parentVerificationStatus === 'approved'
}

export function canSubmitParentVerification(
  status: VerificationStatus | undefined,
  latestApp: ParentVerificationApplication | null,
): { ok: boolean; reason: string | null } {
  if (status === 'approved') {
    return { ok: false, reason: 'Your account is already verified.' }
  }
  if (status === 'pending_review') {
    return { ok: false, reason: 'Your application is already under review.' }
  }
  if (latestApp?.status === 'pending_review') {
    return { ok: false, reason: 'Your application is already under review.' }
  }
  return { ok: true, reason: null }
}
