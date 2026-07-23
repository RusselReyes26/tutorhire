import type { NotificationPreferences } from '@/types/notificationPreferences'

/** @deprecated Prefer NotificationPreferences — alias kept for existing imports. */
export type StudentNotificationPreferences = NotificationPreferences

export interface StudentProfile {
  uid: string
  email: string
  firstName: string
  /** Optional middle name / initial. */
  middleName: string
  lastName: string
  phone: string
  /** Computed full address for display */
  address: string
  barangay: string
  addressLine: string
  grade: string
  school: string
  gender: string
  birthdate: string
  /** Calendar year from birthdate; used by security rules for minor checks. */
  birthYear?: number | null
  /** Ages 6–14: parent link required before booking or messaging. */
  requiresParentGuardian?: boolean
  /** Ages 15–17: parental consent attestation required (not parent link). */
  requiresTeenParentConsent?: boolean
  /** ISO timestamp when the student confirmed parental permission (15–17). */
  parentConsentAcceptedAt?: string | null
  bio: string
  avatarUrl: string | null
  location: string
  notificationPreferences: StudentNotificationPreferences
  createdAt: string
  updatedAt: string
}

export interface UpdateStudentProfileInput {
  firstName?: string
  middleName?: string
  lastName?: string
  phone?: string
  address?: string
  barangay?: string
  addressLine?: string
  grade?: string
  school?: string
  gender?: string
  /** Only allowed when the profile has no birthdate yet (eligibility setup). */
  birthdate?: string
  parentConsentAcceptedAt?: string | null
  bio?: string
  avatarUrl?: string | null
  location?: string
  notificationPreferences?: Partial<StudentNotificationPreferences>
}
