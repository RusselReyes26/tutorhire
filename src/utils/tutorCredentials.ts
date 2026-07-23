import type { TutorCredential } from '@/types/tutorCredential'
import { MAX_TUTOR_CREDENTIALS } from '@/constants/tutorProfile'

export function countActiveCredentials(credentials: TutorCredential[]): number {
  return credentials.filter((c) => c.status === 'pending' || c.status === 'approved').length
}

export function canSubmitMoreCredentials(credentials: TutorCredential[]): boolean {
  return countActiveCredentials(credentials) < MAX_TUTOR_CREDENTIALS
}

export function getApprovedCredentials(credentials: TutorCredential[]): TutorCredential[] {
  return credentials.filter((c) => c.status === 'approved')
}

export function getPendingCredentials(credentials: TutorCredential[]): TutorCredential[] {
  return credentials.filter((c) => c.status === 'pending')
}

export function isCredentialImage(mimeType: string): boolean {
  return mimeType === 'image/jpeg' || mimeType === 'image/png'
}

export function isCredentialPdf(mimeType: string, fileName?: string | null): boolean {
  return mimeType === 'application/pdf' || !!fileName?.toLowerCase().endsWith('.pdf')
}

export function credentialStatusLabel(status: TutorCredential['status']): string {
  switch (status) {
    case 'pending':
      return 'Waiting for admin review'
    case 'approved':
      return 'Verified — type listed on public profile (file stays private)'
    case 'rejected':
      return 'Rejected — update and re-submit'
  }
}
