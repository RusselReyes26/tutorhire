import { RESUBMIT_WINDOW_DAYS } from '@/constants/verification'
import type { TutorProfile } from '@/types/tutor'
import type { ApplicationReviewStatus, VerificationApplication } from '@/types/verification'

export function isViewableImageUrl(url: string): boolean {
  return url.includes('/image/upload/') || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url)
}

export function canOpenInLightbox(url: string): boolean {
  return isViewableImageUrl(url) || /\.pdf(\?|$)/i.test(url) || url.includes('/raw/upload/')
}

export function formatApplicationShortId(id: string): string {
  if (id.length <= 12) return id.toUpperCase()
  return id.slice(0, 8).toUpperCase()
}

export function formatVerificationSubmittedAt(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function getApplicationQueueStatusLabel(status: ApplicationReviewStatus): string {
  switch (status) {
    case 'pending_review':
      return 'Applied — not live yet'
    case 'approved':
      return 'Approved'
    case 'rejected':
      return 'Rejected'
  }
}

export function getApplicationQueueStatusClass(status: ApplicationReviewStatus): string {
  switch (status) {
    case 'approved':
      return 'admin-verif-status-approved'
    case 'rejected':
      return 'admin-verif-status-rejected'
    default:
      return 'admin-verif-status-applied'
  }
}

export function getPrimaryTutorSubject(tutorId: string, tutorsById: Map<string, TutorProfile>): string {
  const tutor = tutorsById.get(tutorId)
  if (!tutor?.subjects.length) return '—'
  if (tutor.subjects.length === 1) return tutor.subjects[0]!
  return tutor.subjects[0]!
}

export function buildVerificationDocEntries(app: VerificationApplication): { label: string; url: string }[] {
  const entries: { label: string; url: string }[] = [
    { label: 'ID Front', url: app.documents.idFrontUrl },
    { label: 'ID Back', url: app.documents.idBackUrl },
    { label: 'Diploma', url: app.documents.diplomaUrl },
  ]

  app.documents.certificateUrls.forEach((url, index) => {
    entries.push({ label: `Certificate ${index + 1}`, url })
  })

  if (app.documents.resumeUrl) {
    entries.push({ label: 'Resume', url: app.documents.resumeUrl })
  }

  return entries.filter((entry) => entry.url.trim().length > 0)
}

export function buildParentVerificationDocEntries(app: {
  documents: { idFrontUrl: string; idBackUrl: string }
}): { label: string; url: string }[] {
  return [
    { label: 'ID Front', url: app.documents.idFrontUrl },
    { label: 'ID Back', url: app.documents.idBackUrl },
  ].filter((entry) => entry.url.trim().length > 0)
}

export function countApplicationsByStatus(applications: VerificationApplication[]) {
  return {
    pending: applications.filter((app) => app.status === 'pending_review').length,
    approved: applications.filter((app) => app.status === 'approved').length,
    rejected: applications.filter((app) => app.status === 'rejected').length,
  }
}

export type VerificationQueueFilter = ApplicationReviewStatus | 'all'

export function filterApplicationsByQueue(
  applications: VerificationApplication[],
  filter: VerificationQueueFilter,
): VerificationApplication[] {
  if (filter === 'all') return applications
  return applications.filter((app) => app.status === filter)
}

export function sortApplicationsBySubmittedAt(applications: VerificationApplication[]): VerificationApplication[] {
  return [...applications].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  )
}

export function findNextPendingApplication(
  applications: VerificationApplication[],
  afterId?: string,
): VerificationApplication | null {
  const pending = applications
    .filter((app) => app.status === 'pending_review' && app.id !== afterId)
    .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
  return pending[0] ?? null
}

export const VERIF_NOTICE_COLLAPSED_KEY = 'tutorhire-admin-verif-notice-collapsed'

export { RESUBMIT_WINDOW_DAYS }
