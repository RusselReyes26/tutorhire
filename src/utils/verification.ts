import { RESUBMIT_WINDOW_DAYS } from '@/constants/verification'
import type { VerificationApplication, VerificationStatus } from '@/types/verification'
import type { TutorProfile } from '@/types/tutor'
import { isTutorProfileComplete } from '@/services/tutors'

import { isTutorSuspended } from '@/utils/tutorSuspension'

export function isTutorVerified(tutor: TutorProfile): boolean {
  return tutor.verified && tutor.verificationStatus === 'approved'
}

export function isTutorBookable(tutor: TutorProfile): boolean {
  return isTutorVerified(tutor) && !isTutorSuspended(tutor)
}

export function getVerificationStatusLabel(status: VerificationStatus): string {
  switch (status) {
    case 'not_started':
      return 'Not live yet'
    case 'pending_review':
      return 'Applied — not live yet'
    case 'approved':
      return 'Verified · live'
    case 'rejected':
      return 'Application declined'
  }
}

export function getVerificationStatusStyle(status: VerificationStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-green-100 text-green-800'
    case 'pending_review':
      return 'bg-amber-100 text-amber-800'
    case 'rejected':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

export function canSubmitVerification(
  tutor: TutorProfile | null,
  latest: VerificationApplication | null,
): { allowed: boolean; reason?: string; needsProfileSetup?: boolean } {
  if (!tutor || !isTutorProfileComplete(tutor)) {
    return {
      allowed: false,
      needsProfileSetup: true,
      reason: tutor
        ? 'Add at least one subject, your hourly rate, and a short bio on My Profile before applying.'
        : 'You have not saved a tutor profile yet. Add subjects, rate, and bio on My Profile first.',
    }
  }
  if (tutor.verificationStatus === 'approved' || tutor.verified) {
    return { allowed: false, reason: 'You are already a verified tutor.' }
  }
  if (tutor.verificationStatus === 'pending_review') {
    return { allowed: false, reason: 'Your application is already under review.' }
  }
  if (tutor.verificationStatus === 'rejected' && latest?.reviewedAt) {
    const reviewedAt = new Date(latest.reviewedAt)
    const deadline = new Date(reviewedAt)
    deadline.setDate(deadline.getDate() + RESUBMIT_WINDOW_DAYS)
    if (new Date() > deadline) {
      return {
        allowed: false,
        reason: `The ${RESUBMIT_WINDOW_DAYS}-day re-submission window has expired. Contact support.`,
      }
    }
  }
  return { allowed: true }
}
