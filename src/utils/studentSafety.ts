import type { StudentProfile } from '@/types/student'
import {
  STUDENT_ADULT_MIN_AGE,
  STUDENT_MIN_AGE,
  STUDENT_PARENT_LINK_MAX_AGE,
  STUDENT_TEEN_MAX_AGE,
  STUDENT_TEEN_MIN_AGE,
} from '@/constants/studentEligibility'
import { TUTOR_AGE_REQUIREMENT_SHORT, TUTOR_MIN_AGE } from '@/constants/tutorEligibility'

/** @deprecated Use STUDENT_ADULT_MIN_AGE */
export const MINOR_AGE_THRESHOLD = STUDENT_ADULT_MIN_AGE

export type StudentAgeBand = 'too_young' | 'child' | 'teen' | 'adult' | 'unknown'

/** Normalize common DOB formats to YYYY-MM-DD for inputs, rules, and age checks. */
export function normalizeStudentBirthdate(birthdate: string): string | null {
  const trimmed = birthdate.trim()
  if (!trimmed) return null

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (iso) {
    const [, y, m, d] = iso
    const parsed = new Date(`${y}-${m}-${d}T12:00:00`)
    if (Number.isNaN(parsed.getTime())) return null
    return `${y}-${m}-${d}`
  }

  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed)
  if (slash) {
    const a = Number(slash[1])
    const b = Number(slash[2])
    const y = slash[3]
    // Prefer MM/DD/YYYY (US); if first part > 12, treat as DD/MM/YYYY.
    const month = a > 12 ? b : a
    const day = a > 12 ? a : b
    const m = String(month).padStart(2, '0')
    const d = String(day).padStart(2, '0')
    const parsed = new Date(`${y}-${m}-${d}T12:00:00`)
    if (Number.isNaN(parsed.getTime())) return null
    if (parsed.getFullYear() !== Number(y) || parsed.getMonth() + 1 !== month || parsed.getDate() !== day) {
      return null
    }
    return `${y}-${m}-${d}`
  }

  return null
}

export function calculateAgeFromBirthdate(birthdate: string, asOf: Date = new Date()): number | null {
  const normalized = normalizeStudentBirthdate(birthdate)
  if (!normalized) return null

  const parsed = new Date(`${normalized}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return null

  let age = asOf.getFullYear() - parsed.getFullYear()
  const monthDiff = asOf.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && asOf.getDate() < parsed.getDate())) {
    age -= 1
  }

  return age >= 0 ? age : null
}

export function getStudentAgeBand(birthdate: string, asOf: Date = new Date()): StudentAgeBand {
  const age = calculateAgeFromBirthdate(birthdate, asOf)
  if (age === null) return 'unknown'
  if (age < STUDENT_MIN_AGE) return 'too_young'
  if (age <= STUDENT_PARENT_LINK_MAX_AGE) return 'child'
  if (age <= STUDENT_TEEN_MAX_AGE) return 'teen'
  return 'adult'
}

export function validateStudentBirthdateForRegistration(birthdate: string): string | null {
  const trimmed = birthdate.trim()
  if (!trimmed) return 'Date of birth is required for student accounts.'
  const band = getStudentAgeBand(trimmed)
  if (band === 'unknown') return 'Enter a valid date of birth.'
  if (band === 'too_young') {
    return `TutorHire is for students aged ${STUDENT_MIN_AGE} and above. A parent or guardian may contact support for assistance.`
  }
  return null
}

export function validateTutorBirthdateForRegistration(birthdate: string): string | null {
  const trimmed = birthdate.trim()
  if (!trimmed) return 'Date of birth is required for tutor accounts.'
  const age = calculateAgeFromBirthdate(trimmed)
  if (age === null) return 'Enter a valid date of birth.'
  if (age < TUTOR_MIN_AGE) return TUTOR_AGE_REQUIREMENT_SHORT
  return null
}

export function computeRequiresParentGuardian(birthdate: string): boolean {
  return getStudentAgeBand(birthdate) === 'child'
}

export function computeRequiresTeenParentConsent(birthdate: string): boolean {
  return getStudentAgeBand(birthdate) === 'teen'
}

export function studentRequiresParentGuardian(profile: Pick<StudentProfile, 'birthdate'>): boolean {
  return computeRequiresParentGuardian(profile.birthdate)
}

export function isMinorFromBirthdate(birthdate: string, asOf: Date = new Date()): boolean {
  const age = calculateAgeFromBirthdate(birthdate, asOf)
  if (age === null) return true
  return age < STUDENT_ADULT_MIN_AGE
}

export function studentNeedsTeenParentConsent(
  profile: Pick<StudentProfile, 'birthdate' | 'parentConsentAcceptedAt'>,
): boolean {
  if (!computeRequiresTeenParentConsent(profile.birthdate)) return false
  return !profile.parentConsentAcceptedAt?.trim()
}

export function formatStudentAgeBandLabel(band: StudentAgeBand): string {
  switch (band) {
    case 'child':
      return `Ages ${STUDENT_MIN_AGE}–${STUDENT_PARENT_LINK_MAX_AGE}`
    case 'teen':
      return `Ages ${STUDENT_TEEN_MIN_AGE}–${STUDENT_TEEN_MAX_AGE}`
    case 'adult':
      return `${STUDENT_ADULT_MIN_AGE}+`
    case 'too_young':
      return `Under ${STUDENT_MIN_AGE}`
    default:
      return 'Unknown'
  }
}
