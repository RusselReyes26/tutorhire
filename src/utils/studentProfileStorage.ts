import type { StudentProfile } from '@/types/student'
import { DEFAULT_STUDENT_GRADE } from '@/constants/studentGrades'
import { studentDisplayName } from '@/services/students'

let profileCache: Record<string, StudentProfile> = {}

export function setStudentProfileCache(profile: StudentProfile): void {
  profileCache[profile.uid] = profile
}

export function getCachedStudentProfile(uid: string): StudentProfile | null {
  return profileCache[uid] ?? null
}

export function loadStudentGrade(uid: string): string {
  return profileCache[uid]?.grade?.trim() || DEFAULT_STUDENT_GRADE
}

export function loadStudentDisplayName(uid: string, fallback: string): string {
  const cached = profileCache[uid]
  if (cached) return studentDisplayName(cached)
  return fallback
}

export function clearStudentProfileCache(uid: string): void {
  delete profileCache[uid]
}
