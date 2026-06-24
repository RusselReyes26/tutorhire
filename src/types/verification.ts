export type VerificationStatus = 'not_started' | 'pending_review' | 'approved' | 'rejected'

export type ApplicationReviewStatus = 'pending_review' | 'approved' | 'rejected'

export interface VerificationDocuments {
  idFrontUrl: string
  idBackUrl: string
  diplomaUrl: string
  certificateUrls: string[]
  resumeUrl: string | null
}

export interface VerificationApplication {
  id: string
  tutorId: string
  tutorName: string
  email: string
  legalName: string
  phone: string
  address: string
  education: string
  experienceYears: number
  teachingStatement: string
  idType: string
  documents: VerificationDocuments
  paymentScreenshotUrl: string
  paymentAmount: number
  termsAcceptedAt: string
  status: ApplicationReviewStatus
  rejectionReason: string | null
  reviewedBy: string | null
  submittedAt: string
  reviewedAt: string | null
  /** Assigned when admin approves, e.g. TH-VER-0026 */
  credentialId: string | null
}

export interface SubmitVerificationInput {
  tutorId: string
  tutorName: string
  email: string
  legalName: string
  phone: string
  address: string
  education: string
  experienceYears: number
  teachingStatement: string
  idType: string
  documents: VerificationDocuments
  paymentScreenshotUrl: string
  termsAcceptedAt: string
}
