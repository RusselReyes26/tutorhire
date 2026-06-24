import { DEFAULT_TUTOR_AVATARS } from '@/constants/tutorProfile'
import type { TutorGender, TutorProfile } from '@/types/tutor'

export function getDefaultTutorAvatarUrl(gender: TutorGender): string {
  if (gender === 'male') return DEFAULT_TUTOR_AVATARS.male
  if (gender === 'female') return DEFAULT_TUTOR_AVATARS.female
  return DEFAULT_TUTOR_AVATARS.neutral
}

/** Approved photo only — pending uploads are never shown publicly. */
export function getApprovedTutorPhotoUrl(tutor: Pick<TutorProfile, 'profilePhotoUrl'>): string | null {
  return tutor.profilePhotoUrl || null
}

export function getTutorAvatarUrl(
  tutor: Pick<TutorProfile, 'profilePhotoUrl' | 'gender'>,
): string {
  return getApprovedTutorPhotoUrl(tutor) ?? getDefaultTutorAvatarUrl(tutor.gender)
}

export function isUsingDefaultTutorAvatar(tutor: Pick<TutorProfile, 'profilePhotoUrl'>): boolean {
  return !tutor.profilePhotoUrl
}

export function profilePhotoStatusLabel(tutor: Pick<TutorProfile, 'profilePhotoPending'>): string | null {
  const pending = tutor.profilePhotoPending
  if (!pending) return null
  if (pending.status === 'pending') return 'Photo submitted — waiting for admin approval'
  if (pending.status === 'rejected') return 'Photo declined — upload a new one'
  return null
}
