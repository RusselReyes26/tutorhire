import type { TutorGender } from '@/types/tutor'

export type ProfilePhotoSubmissionStatus = 'pending' | 'rejected'

export interface TutorProfilePhotoSubmission {
  fileUrl: string
  fileName: string
  mimeType: string
  status: ProfilePhotoSubmissionStatus
  rejectionReason: string | null
  submittedAt: string
  reviewedAt: string | null
  reviewedBy: string | null
}

export interface PendingProfilePhotoReview extends TutorProfilePhotoSubmission {
  tutorId: string
  tutorName: string
  tutorEmail: string
  gender: TutorGender
  currentApprovedPhotoUrl: string | null
}
