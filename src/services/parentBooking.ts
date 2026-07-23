import { getUserProfile } from '@/services/users'
import { getParentSuspensionStatus } from '@/services/parentSuspension'
import { isAccountPermanentlyBanned } from '@/utils/accountDiscipline'
import { isParentVerified } from '@/utils/parentVerification'
import { isConfirmedParentOfStudent } from './parentStudentLinks'

export interface ParentBookingEligibility {
  verified: boolean
  canBook: boolean
  reason: string | null
}

export async function getParentBookingEligibility(
  parentId: string,
  studentId?: string,
): Promise<ParentBookingEligibility> {
  const parent = await getUserProfile(parentId)
  if (!parent || parent.role !== 'parent') {
    return {
      verified: false,
      canBook: false,
      reason: 'Only parent accounts can book on behalf of a student.',
    }
  }

  if (isAccountPermanentlyBanned(parent)) {
    return {
      verified: isParentVerified(parent),
      canBook: false,
      reason: parent.banReason?.trim() || 'Your parent account has been permanently banned from TutorHire.',
    }
  }

  const parentSuspension = await getParentSuspensionStatus(parentId)
  if (parentSuspension.suspended) {
    return {
      verified: isParentVerified(parent),
      canBook: false,
      reason: parentSuspension.reason,
    }
  }

  if (!isParentVerified(parent)) {
    const status = parent.parentVerificationStatus ?? 'not_started'
    if (status === 'pending_review') {
      return {
        verified: false,
        canBook: false,
        reason: 'Your ID verification is under review. You can book once approved.',
      }
    }
    if (status === 'rejected') {
      return {
        verified: false,
        canBook: false,
        reason: 'Your verification was declined. Resubmit from Parent Verification to book sessions.',
      }
    }
    return {
      verified: false,
      canBook: false,
      reason: 'Complete parent ID verification before booking sessions for your child.',
    }
  }

  if (studentId) {
    const linked = await isConfirmedParentOfStudent(parentId, studentId)
    if (!linked) {
      return {
        verified: true,
        canBook: false,
        reason: 'This student must confirm your link request before you can book on their behalf.',
      }
    }
  }

  return { verified: true, canBook: true, reason: null }
}
