import type { ApplicationReviewStatus, VerificationStatus } from '@/types/verification'

export type { VerificationStatus }

export interface ParentVerificationDocuments {
  idFrontUrl: string
  idBackUrl: string
}

export interface ParentVerificationApplication {
  id: string
  parentId: string
  parentName: string
  email: string
  legalName: string
  phone: string
  address: string
  idType: string
  documents: ParentVerificationDocuments
  status: ApplicationReviewStatus
  rejectionReason: string | null
  reviewedBy: string | null
  submittedAt: string
  reviewedAt: string | null
}

export interface SubmitParentVerificationInput {
  parentId: string
  parentName: string
  email: string
  legalName: string
  phone: string
  address: string
  idType: string
  documents: ParentVerificationDocuments
}
