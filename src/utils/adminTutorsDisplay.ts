import type { TutorProfile } from '@/types/tutor'

export type AdminTutorVerifiedFilter = 'all' | 'verified' | 'unverified'

export type AdminTutorSort =
  | 'name_asc'
  | 'name_desc'
  | 'joined_newest'
  | 'joined_oldest'
  | 'rate_high'
  | 'rate_low'

export const ADMIN_TUTOR_VERIFIED_FILTERS: { value: AdminTutorVerifiedFilter; label: string }[] = [
  { value: 'all', label: 'All tutors' },
  { value: 'verified', label: 'Verified' },
  { value: 'unverified', label: 'Not verified' },
]

export const ADMIN_TUTOR_SORT_OPTIONS: { value: AdminTutorSort; label: string }[] = [
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
  { value: 'joined_newest', label: 'Newest registered' },
  { value: 'joined_oldest', label: 'Oldest registered' },
  { value: 'rate_high', label: 'Highest rate' },
  { value: 'rate_low', label: 'Lowest rate' },
]

export function parseAdminTutorVerifiedFilter(value: string | null): AdminTutorVerifiedFilter {
  if (value === 'verified' || value === 'unverified') return value
  return 'all'
}

export function parseAdminTutorSort(value: string | null): AdminTutorSort {
  const valid: AdminTutorSort[] = [
    'name_asc',
    'name_desc',
    'joined_newest',
    'joined_oldest',
    'rate_high',
    'rate_low',
  ]
  return valid.includes(value as AdminTutorSort) ? (value as AdminTutorSort) : 'name_asc'
}

function joinedMs(tutor: TutorProfile): number {
  const ms = new Date(tutor.createdAt).getTime()
  return Number.isNaN(ms) ? 0 : ms
}

export function filterAdminTutors(
  tutors: TutorProfile[],
  input: { search?: string; verified?: AdminTutorVerifiedFilter },
): TutorProfile[] {
  const search = input.search?.trim().toLowerCase() ?? ''
  const verified = input.verified ?? 'all'

  return tutors.filter((tutor) => {
    if (search) {
      const haystack = `${tutor.displayName} ${tutor.email}`.toLowerCase()
      if (!haystack.includes(search)) return false
    }
    if (verified === 'verified' && !tutor.verified) return false
    if (verified === 'unverified' && tutor.verified) return false
    return true
  })
}

export function sortAdminTutors(tutors: TutorProfile[], sort: AdminTutorSort): TutorProfile[] {
  const sorted = [...tutors]
  sorted.sort((a, b) => {
    switch (sort) {
      case 'name_desc':
        return b.displayName.localeCompare(a.displayName) || a.email.localeCompare(b.email)
      case 'joined_newest':
        return joinedMs(b) - joinedMs(a)
      case 'joined_oldest':
        return joinedMs(a) - joinedMs(b)
      case 'rate_high':
        return b.hourlyRate - a.hourlyRate || a.displayName.localeCompare(b.displayName)
      case 'rate_low':
        return a.hourlyRate - b.hourlyRate || a.displayName.localeCompare(b.displayName)
      case 'name_asc':
      default:
        return a.displayName.localeCompare(b.displayName) || a.email.localeCompare(b.email)
    }
  })
  return sorted
}
