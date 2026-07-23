import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  type Timestamp,
} from 'firebase/firestore'
import type { UserRole } from '@/types'
import type {
  AnnouncementAudience,
  CreatePlatformAnnouncementInput,
  PlatformAnnouncement,
} from '@/types/platformAnnouncement'
import { db } from './firebase'
import { isWithinAnnouncementWindow } from '@/utils/announcementTime'

const COLLECTION = 'platformAnnouncements'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapAnnouncement(id: string, data: Record<string, unknown>): PlatformAnnouncement {
  return {
    id,
    title: (data.title as string) ?? '',
    body: (data.body as string) ?? '',
    audience: (data.audience as AnnouncementAudience) ?? 'all',
    createdAt: toIsoString(data.createdAt),
    createdBy: (data.createdBy as string) ?? '',
    createdByName: (data.createdByName as string) ?? 'Admin',
  }
}

function audiencesForRole(role: UserRole): AnnouncementAudience[] {
  if (role === 'admin') return ['student', 'tutor', 'parent', 'all']
  return [role, 'all']
}

export async function listAnnouncementsForRole(
  role: UserRole,
  max = 10,
): Promise<PlatformAnnouncement[]> {
  const audiences = audiencesForRole(role)
  const snapshot = await getDocs(
    query(
      collection(db, COLLECTION),
      where('audience', 'in', audiences),
      orderBy('createdAt', 'desc'),
      limit(Math.max(max * 3, 30)),
    ),
  )
  return snapshot.docs
    .map((docSnap) => mapAnnouncement(docSnap.id, docSnap.data()))
    .filter((item) => isWithinAnnouncementWindow(item.createdAt))
    .slice(0, max)
}

export async function listAllAnnouncements(max = 50): Promise<PlatformAnnouncement[]> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), orderBy('createdAt', 'desc'), limit(max)),
  )
  return snapshot.docs.map((docSnap) => mapAnnouncement(docSnap.id, docSnap.data()))
}

export async function createPlatformAnnouncement(
  input: CreatePlatformAnnouncementInput,
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTION), {
    title: input.title.trim(),
    body: input.body.trim().slice(0, 500),
    audience: input.audience,
    createdBy: input.createdBy,
    createdByName: input.createdByName.trim() || 'Admin',
    createdAt: serverTimestamp(),
  })
  return docRef.id
}

export async function deletePlatformAnnouncement(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id))
}

export function announcementAudienceLabel(audience: AnnouncementAudience): string {
  const labels: Record<AnnouncementAudience, string> = {
    all: 'Everyone',
    student: 'Students',
    tutor: 'Tutors',
    parent: 'Parents',
  }
  return labels[audience]
}
