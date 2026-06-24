import type { StudentProfile } from '@/types/student'

export const MINOR_AGE_THRESHOLD = 18

export function calculateAgeFromBirthdate(birthdate: string, asOf: Date = new Date()): number | null {
  const trimmed = birthdate.trim()
  if (!trimmed) return null

  const parsed = new Date(`${trimmed}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return null

  let age = asOf.getFullYear() - parsed.getFullYear()
  const monthDiff = asOf.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && asOf.getDate() < parsed.getDate())) {
    age -= 1
  }

  return age >= 0 ? age : null
}

export function isMinorFromBirthdate(birthdate: string, asOf: Date = new Date()): boolean {
  const age = calculateAgeFromBirthdate(birthdate, asOf)
  if (age === null) return true
  return age < MINOR_AGE_THRESHOLD
}

export function computeRequiresParentGuardian(birthdate: string): boolean {
  return isMinorFromBirthdate(birthdate)
}

export function studentRequiresParentGuardian(profile: Pick<StudentProfile, 'birthdate'>): boolean {
  return computeRequiresParentGuardian(profile.birthdate)
}
