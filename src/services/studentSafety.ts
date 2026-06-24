import { getStudentProfile } from '@/services/students'
import { hasLinkedParent } from '@/services/parents'
import { studentRequiresParentGuardian } from '@/utils/studentSafety'

export interface StudentSelfServiceEligibility {
  canBook: boolean
  requiresParentLink: boolean
  birthdateMissing: boolean
  reason: string | null
}

export async function getStudentSelfServiceEligibility(
  studentId: string,
): Promise<StudentSelfServiceEligibility> {
  const profile = await getStudentProfile(studentId)
  const birthdateMissing = !profile?.birthdate?.trim()
  const requiresParentLink = profile ? studentRequiresParentGuardian(profile) : true

  if (birthdateMissing) {
    return {
      canBook: false,
      requiresParentLink: true,
      birthdateMissing: true,
      reason: 'Add your birthdate on your profile before booking or messaging tutors.',
    }
  }

  if (!requiresParentLink) {
    return {
      canBook: true,
      requiresParentLink: false,
      birthdateMissing: false,
      reason: null,
    }
  }

  const linked = await hasLinkedParent(studentId)
  if (linked) {
    return {
      canBook: true,
      requiresParentLink: true,
      birthdateMissing: false,
      reason: null,
    }
  }

  return {
    canBook: false,
    requiresParentLink: true,
    birthdateMissing: false,
    reason:
      'A parent must link your account before you can book or message tutors. Ask your parent to link you from their account using your student email.',
  }
}
