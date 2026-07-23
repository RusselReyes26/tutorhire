import type { VerificationStatus } from '@/types/verification'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import type { AccountBanMeta, SuspensionMeta } from '@/types/suspension'

export type UserRole = 'student' | 'parent' | 'tutor' | 'admin'

export interface AppUser extends SuspensionMeta, AccountBanMeta {
  uid: string
  email: string
  displayName: string
  role: UserRole
  createdAt: string
  /** UIDs of student accounts linked to this parent. */
  linkedStudentIds?: string[]
  /** UIDs of parent accounts linked to this student. */
  linkedParentIds?: string[]
  /** Optional profile photo (parents and other users without a role-specific profile doc). */
  photoURL?: string | null
  /** Parent ID verification — mirrors tutor verificationStatus. */
  parentVerificationStatus?: VerificationStatus
  /** Epoch ms — students cannot book until this time (no-show suspension). */
  suspendedUntilMs?: number | null
  noShowSuspensionCount?: number
  /** ISO timestamp — updated on each authenticated session. */
  lastLoginAt?: string
  /** Platform Terms + Privacy version accepted at registration. */
  platformTermsVersion?: string | null
  platformTermsAcceptedAt?: string | null
  /** Set when a parent completes their first booking acknowledgment. */
  parentBookingPolicyAcknowledgedAt?: string | null

  /** ISO timestamp — when the workplace tutorial was completed or skipped. */
  workplaceTutorialCompletedAt?: string | null
  /** Content version of the last completed workplace tutorial. */
  workplaceTutorialVersion?: number | null
  /** In-app / email notification toggles (used by parent workplace). */
  notificationPreferences?: NotificationPreferences
  /** When false, presence shows as offline to others. Defaults to true. */
  showOnlineStatus?: boolean
  /**
   * YYYY-MM-DD on student accounts — used so parents can verify DOB when linking
   * without reading the private students/{uid} profile.
   */
  birthdate?: string | null
}
