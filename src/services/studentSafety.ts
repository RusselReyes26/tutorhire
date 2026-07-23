import { getStudentProfile } from '@/services/students'
import { getUserProfile } from '@/services/users'
import { isAccountPermanentlyBanned } from '@/utils/accountDiscipline'
import { getStudentSuspensionStatus } from '@/services/studentSuspension'
import { hasLinkedParent } from '@/services/parents'
import {
  computeRequiresParentGuardian,
  computeRequiresTeenParentConsent,
  getStudentAgeBand,
  studentNeedsTeenParentConsent,
  type StudentAgeBand,
} from '@/utils/studentSafety'

export interface StudentSelfServiceEligibility {
  canBook: boolean
  requiresParentLink: boolean
  requiresTeenConsent: boolean
  birthdateMissing: boolean
  teenConsentMissing: boolean
  suspended: boolean
  ageBand: StudentAgeBand
  reason: string | null
}

export async function getStudentSelfServiceEligibility(
  studentId: string,
): Promise<StudentSelfServiceEligibility> {
  const user = await getUserProfile(studentId)
  if (user && isAccountPermanentlyBanned(user)) {
    return {
      canBook: false,
      requiresParentLink: false,
      requiresTeenConsent: false,
      birthdateMissing: false,
      teenConsentMissing: false,
      suspended: true,
      ageBand: 'unknown',
      reason: user.banReason?.trim() || 'Your account has been permanently banned from booking on TutorHire.',
    }
  }

  const suspension = await getStudentSuspensionStatus(studentId)
  if (suspension.suspended) {
    return {
      canBook: false,
      requiresParentLink: false,
      requiresTeenConsent: false,
      birthdateMissing: false,
      teenConsentMissing: false,
      suspended: true,
      ageBand: 'unknown',
      reason: suspension.reason,
    }
  }

  const profile = await getStudentProfile(studentId)
  const birthdateMissing = !profile?.birthdate?.trim()
  const ageBand = profile?.birthdate ? getStudentAgeBand(profile.birthdate) : 'unknown'
  const requiresParentLink = profile ? computeRequiresParentGuardian(profile.birthdate) : false
  const requiresTeenConsent = profile ? computeRequiresTeenParentConsent(profile.birthdate) : false
  const teenConsentMissing = profile ? studentNeedsTeenParentConsent(profile) : false

  if (birthdateMissing) {
    return {
      canBook: false,
      requiresParentLink: false,
      requiresTeenConsent: false,
      birthdateMissing: true,
      teenConsentMissing: false,
      suspended: false,
      ageBand: 'unknown',
      reason: 'Add your date of birth in Account Settings before booking or messaging tutors.',
    }
  }

  if (teenConsentMissing) {
    return {
      canBook: false,
      requiresParentLink: false,
      requiresTeenConsent: true,
      birthdateMissing: false,
      teenConsentMissing: true,
      suspended: false,
      ageBand,
      reason:
        'Confirm parental permission in Account Settings before booking or messaging tutors.',
    }
  }

  if (requiresParentLink) {
    const linked = await hasLinkedParent(studentId)
    if (!linked) {
      return {
        canBook: false,
        requiresParentLink: true,
        requiresTeenConsent: false,
        birthdateMissing: false,
        teenConsentMissing: false,
        suspended: false,
        ageBand,
        reason:
          'A verified parent must send a link request and you must confirm it in Settings before you can book or message tutors.',
      }
    }
  }

  return {
    canBook: true,
    requiresParentLink,
    requiresTeenConsent,
    birthdateMissing: false,
    teenConsentMissing: false,
    suspended: false,
    ageBand,
    reason: null,
  }
}

export async function studentEligibilitySetupComplete(studentId: string): Promise<boolean> {
  const profile = await getStudentProfile(studentId)
  if (!profile?.birthdate?.trim()) return false
  if (studentNeedsTeenParentConsent(profile)) return false
  return true
}
