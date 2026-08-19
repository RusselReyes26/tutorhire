import type { MeetingPlace } from '@/constants/rosarioLocation'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import type { VerificationStatus } from '@/types/verification'
import type { AccountBanMeta, SuspensionMeta } from '@/types/suspension'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfilePhotoSubmission } from '@/types/tutorProfilePhoto'

export type { VerificationStatus }

export type EducationalAttainment =
  | 'high_school'
  | 'college_undergraduate'
  | 'bachelors'
  | 'masters'
  | 'doctorate'

export type TutoringMode = 'online' | 'home' | 'both'

export type TutorGender = 'male' | 'female' | 'prefer_not_to_say' | ''

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

export interface AvailabilitySlot {
  day: DayOfWeek
  startTime: string
  endTime: string
}

export interface TutorProfile extends SuspensionMeta, AccountBanMeta {
  uid: string
  displayName: string
  email: string
  gender: TutorGender
  /** YYYY-MM-DD from registration; empty for legacy accounts. Locked once set. */
  birthdate: string
  profilePhotoUrl: string | null
  profilePhotoPending: TutorProfilePhotoSubmission | null
  professionalTitle: string
  educationalAttainment: EducationalAttainment | ''
  school: string
  degreeProgram: string
  yearsOfExperience: number
  certificationTags: string[]
  subjects: string[]
  hourlyRate: number
  mode: TutoringMode
  bio: string
  /** Optional public contact number (digits only). */
  phone: string
  /** @deprecated Computed display string — use barangay + addressLine */
  location: string
  barangay: string
  addressLine: string
  serviceBarangays: string[]
  meetingPlaces: MeetingPlace[]
  verified: boolean
  verificationStatus: VerificationStatus
  averageRating: number
  ratingCount: number
  availability: AvailabilitySlot[]
  credentials: TutorCredential[]
  profileViewCount: number
  paymentGcash: string
  paymentMaya: string
  bookingTermsAcceptedAt: string | null
  notificationPreferences: NotificationPreferences
  /** Epoch ms — tutor hidden from Find Tutors until this time. */
  suspendedUntilMs: number | null
  noShowSuspensionCount: number
  createdAt: string
  updatedAt: string
  /** Admin-seeded defense tutor — booking lead time is skipped. Clients cannot set this. */
  demoAccount?: boolean
}

export interface TutorFilters {
  search: string
  subject: string
  mode: TutoringMode | 'all'
  barangay: string
  meetingPlace: MeetingPlace | 'all'
  maxRate: number | null
  verifiedOnly: boolean
}
