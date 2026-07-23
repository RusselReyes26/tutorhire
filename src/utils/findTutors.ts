import type { TutorProfile } from '@/types/tutor'
import { isTutorBookable } from '@/utils/verification'
import { isTutorSuspended } from '@/utils/tutorSuspension'
import { tutorPopularBarangayScore } from '@/utils/rosarioAddress'

export const FIND_TUTORS_RATE_MIN = 100
export const FIND_TUTORS_RATE_MAX = 2000
export const FIND_TUTORS_RATE_STEP = 50

export type TutorSortOption = 'recommended' | 'rating' | 'rate-low' | 'rate-high'

export function excludeRejectedTutors(tutors: TutorProfile[]): TutorProfile[] {
  return tutors.filter((tutor) => tutor.verificationStatus !== 'rejected')
}

export function excludeSuspendedTutors(tutors: TutorProfile[]): TutorProfile[] {
  return tutors.filter((tutor) => !isTutorSuspended(tutor) && !tutor.permanentlyBanned)
}

export function sortTutors(tutors: TutorProfile[], sort: TutorSortOption): TutorProfile[] {
  const sorted = [...tutors]

  switch (sort) {
    case 'rating':
      return sorted.sort((a, b) => b.averageRating - a.averageRating)
    case 'rate-low':
      return sorted.sort((a, b) => a.hourlyRate - b.hourlyRate)
    case 'rate-high':
      return sorted.sort((a, b) => b.hourlyRate - a.hourlyRate)
    default:
      return sorted.sort((a, b) => {
        const order = (tutor: TutorProfile) => {
          if (isTutorBookable(tutor)) return 0
          if (tutor.verificationStatus === 'pending_review') return 1
          return 2
        }
        const byStatus = order(a) - order(b)
        if (byStatus !== 0) return byStatus
        const popularDiff = tutorPopularBarangayScore(b) - tutorPopularBarangayScore(a)
        if (popularDiff !== 0) return popularDiff
        if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating
        return b.ratingCount - a.ratingCount
      })
  }
}

export type FindTutorCardTone = 'verified' | 'pending' | 'unavailable'

export function getFindTutorCardTone(tutor: TutorProfile): FindTutorCardTone {
  if (isTutorBookable(tutor)) return 'verified'
  if (tutor.verificationStatus === 'pending_review') return 'pending'
  return 'unavailable'
}
