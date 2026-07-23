import type { PendingCredentialReview } from '@/types/tutorCredential'
import type { PendingProfilePhotoReview } from '@/types/tutorProfilePhoto'
import { formatVerificationSubmittedAt } from '@/utils/adminVerificationDisplay'

export type CredentialQueueFilter = 'all' | 'photo' | 'credential'

export type CredentialQueueItem =
  | { kind: 'photo'; key: string; item: PendingProfilePhotoReview }
  | { kind: 'credential'; key: string; item: PendingCredentialReview }

export function buildCredentialQueue(
  photos: PendingProfilePhotoReview[],
  credentials: PendingCredentialReview[],
): CredentialQueueItem[] {
  const items: CredentialQueueItem[] = [
    ...photos.map((item) => ({ kind: 'photo' as const, key: `photo:${item.tutorId}`, item })),
    ...credentials.map((item) => ({
      kind: 'credential' as const,
      key: `credential:${item.tutorId}:${item.id}`,
      item,
    })),
  ]

  return items.sort(
    (a, b) => new Date(b.item.submittedAt).getTime() - new Date(a.item.submittedAt).getTime(),
  )
}

export function filterCredentialQueue(
  items: CredentialQueueItem[],
  filter: CredentialQueueFilter,
): CredentialQueueItem[] {
  if (filter === 'all') return items
  return items.filter((entry) => entry.kind === filter)
}

export function countCredentialQueue(items: CredentialQueueItem[]) {
  const photos = items.filter((entry) => entry.kind === 'photo').length
  const credentials = items.filter((entry) => entry.kind === 'credential').length
  return { total: items.length, photos, credentials }
}

export function getQueueItemTitle(entry: CredentialQueueItem): string {
  if (entry.kind === 'photo') return entry.item.tutorName
  return entry.item.title
}

export function getQueueItemSubtitle(entry: CredentialQueueItem): string {
  if (entry.kind === 'photo') {
    return `Profile photo · ${entry.item.tutorEmail}`
  }
  return `${entry.item.tutorName} · ${entry.item.issuingBody}`
}

export function getQueueItemTypeLabel(entry: CredentialQueueItem): string {
  return entry.kind === 'photo' ? 'Profile photo' : 'Certificate'
}

export function getQueueItemTypeClass(entry: CredentialQueueItem): string {
  return entry.kind === 'photo' ? 'admin-verif-status-applied' : 'admin-verif-status-approved'
}

export { formatVerificationSubmittedAt as formatCredentialSubmittedAt }
