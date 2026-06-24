import type { ProfileVisibility } from '@/utils/studentSettings'
import { isEligibleToReviewTutor } from './tutorProfileReviews'
import { getStudentProfile } from './students'
import { getStudentSettings } from './studentSettings'

export interface TutorVisibleStudentProfile {
  uid: string
  firstName: string
  lastName: string
  grade: string
  school: string
  bio: string
}

function visibilityAllowsTutor(visibility: ProfileVisibility): boolean {
  return visibility === 'everyone' || visibility === 'tutors'
}

export async function tutorHasCompletedSessionWith(
  tutorId: string,
  studentId: string,
): Promise<boolean> {
  return isEligibleToReviewTutor(tutorId, studentId)
}

export async function canTutorViewStudentProfile(
  tutorId: string,
  studentId: string,
): Promise<boolean> {
  const [hasSession, settings] = await Promise.all([
    tutorHasCompletedSessionWith(tutorId, studentId),
    getStudentSettings(studentId).catch(() => null),
  ])
  if (!hasSession) return false
  const visibility = settings?.profileVisibility ?? 'tutors'
  return visibilityAllowsTutor(visibility)
}

export async function canTutorViewStudentProgress(studentId: string): Promise<boolean> {
  const settings = await getStudentSettings(studentId).catch(() => null)
  return settings?.showProgressToTutors ?? true
}

export async function getStudentProfileForTutor(
  tutorId: string,
  studentId: string,
): Promise<TutorVisibleStudentProfile | null> {
  const allowed = await canTutorViewStudentProfile(tutorId, studentId)
  if (!allowed) return null

  const profile = await getStudentProfile(studentId)
  if (!profile) return null

  const canProgress = await canTutorViewStudentProgress(studentId)

  return {
    uid: profile.uid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    grade: canProgress ? profile.grade : '',
    school: profile.school,
    bio: profile.bio,
  }
}

export async function getStudentProgressSummaryForTutor(
  tutorId: string,
  studentId: string,
): Promise<{ grade: string; school: string } | null> {
  const [canViewProfile, canViewProgress] = await Promise.all([
    canTutorViewStudentProfile(tutorId, studentId),
    canTutorViewStudentProgress(studentId),
  ])
  if (!canViewProfile || !canViewProgress) return null

  const profile = await getStudentProfile(studentId)
  if (!profile) return null

  return { grade: profile.grade, school: profile.school }
}
