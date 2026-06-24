import type { EducationalAttainment } from '@/types/tutor'

export const EDUCATIONAL_ATTAINMENT_OPTIONS: { value: EducationalAttainment; label: string }[] = [
  { value: 'high_school', label: 'High School Graduate' },
  { value: 'college_undergraduate', label: 'College Undergraduate' },
  { value: 'bachelors', label: "Bachelor's Degree" },
  { value: 'masters', label: "Master's Degree" },
  { value: 'doctorate', label: 'Doctorate' },
]

export const CERTIFICATION_TAGS = [
  'Licensed Professional Teacher (LPT)',
  'TESOL',
  'TEFL',
  'NC III',
  'Board Exam Passer',
  'IELTS',
  'Other',
] as const

export const MAX_TUTOR_CREDENTIALS = 5
export const MAX_CREDENTIAL_FILE_BYTES = 10 * 1024 * 1024

export const TUTOR_GENDER_OPTIONS: { value: 'male' | 'female' | 'prefer_not_to_say'; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

export const DEFAULT_TUTOR_AVATARS = {
  male: '/avatars/default-male.svg',
  female: '/avatars/default-female.svg',
  neutral: '/avatars/default-neutral.svg',
} as const

export function formatEducationalAttainment(value: string): string {
  return EDUCATIONAL_ATTAINMENT_OPTIONS.find((o) => o.value === value)?.label ?? ''
}
