import type { AppUser } from '@/types'
import { PLATFORM_LEGAL_VERSION } from '@/constants/platformLegal'

export function needsPlatformTermsReaccept(profile: AppUser | null): boolean {
  if (!profile || profile.role === 'admin') return false
  return profile.platformTermsVersion !== PLATFORM_LEGAL_VERSION
}

export function needsParentBookingPolicyAck(profile: AppUser | null): boolean {
  if (!profile || profile.role !== 'parent') return false
  return !profile.parentBookingPolicyAcknowledgedAt
}
