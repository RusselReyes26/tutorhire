export type CredentialStatus = 'pending' | 'approved' | 'rejected'

export interface TutorCredential {
  id: string
  title: string
  issuingBody: string
  yearIssued: number | null
  fileUrl: string
  fileName: string
  mimeType: string
  status: CredentialStatus
  rejectionReason: string | null
  submittedAt: string
  reviewedAt: string | null
  reviewedBy: string | null
}

export interface PendingCredentialReview extends TutorCredential {
  tutorId: string
  tutorName: string
  tutorEmail: string
}
