import type { VerificationStatus } from '@/types/verification'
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

export interface TutorProfile {
  uid: string
  displayName: string
  email: string
  gender: TutorGender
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
  location: string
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
  createdAt: string
  updatedAt: string
}

export interface TutorFilters {
  search: string
  subject: string
  mode: TutoringMode | 'all'
  maxRate: number | null
  verifiedOnly: boolean
}
