import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfilePhotoSubmission } from '@/types/tutorProfilePhoto'
import type { EducationalAttainment, TutorGender, TutorProfile } from '@/types/tutor'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapCredential(data: Record<string, unknown>): TutorCredential {
  return {
    id: (data.id as string) ?? '',
    title: (data.title as string) ?? '',
    issuingBody: (data.issuingBody as string) ?? '',
    yearIssued: data.yearIssued != null ? Number(data.yearIssued) : null,
    fileUrl: (data.fileUrl as string) ?? '',
    fileName: (data.fileName as string) ?? '',
    mimeType: (data.mimeType as string) ?? '',
    status: (data.status as TutorCredential['status']) ?? 'pending',
    rejectionReason: (data.rejectionReason as string | null) ?? null,
    submittedAt: toIsoString(data.submittedAt),
    reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : null,
    reviewedBy: (data.reviewedBy as string | null) ?? null,
  }
}

function mapProfilePhotoPending(data: Record<string, unknown> | undefined): TutorProfilePhotoSubmission | null {
  if (!data || typeof data !== 'object') return null
  const status = data.status as TutorProfilePhotoSubmission['status'] | undefined
  if (status !== 'pending' && status !== 'rejected') return null
  return {
    fileUrl: (data.fileUrl as string) ?? '',
    fileName: (data.fileName as string) ?? '',
    mimeType: (data.mimeType as string) ?? 'image/jpeg',
    status,
    rejectionReason: (data.rejectionReason as string | null) ?? null,
    submittedAt: toIsoString(data.submittedAt),
    reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : null,
    reviewedBy: (data.reviewedBy as string | null) ?? null,
  }
}

function mapGender(value: unknown): TutorGender {
  if (value === 'male' || value === 'female' || value === 'prefer_not_to_say') return value
  return ''
}

export function mapTutorProfile(data: Record<string, unknown>, uid: string): TutorProfile {
  const attainment = (data.educationalAttainment as string) ?? ''
  const validAttainment: EducationalAttainment | '' = [
    'high_school',
    'college_undergraduate',
    'bachelors',
    'masters',
    'doctorate',
  ].includes(attainment)
    ? (attainment as EducationalAttainment)
    : ''

  return {
    uid,
    displayName: (data.displayName as string) ?? '',
    email: (data.email as string) ?? '',
    gender: mapGender(data.gender),
    profilePhotoUrl: (data.profilePhotoUrl as string | null) ?? null,
    profilePhotoPending: mapProfilePhotoPending(data.profilePhotoPending as Record<string, unknown> | undefined),
    professionalTitle: (data.professionalTitle as string) ?? '',
    educationalAttainment: validAttainment,
    school: (data.school as string) ?? '',
    degreeProgram: (data.degreeProgram as string) ?? '',
    yearsOfExperience: Number(data.yearsOfExperience) || 0,
    certificationTags: (data.certificationTags as string[]) ?? [],
    subjects: (data.subjects as string[]) ?? [],
    hourlyRate: Number(data.hourlyRate) || 0,
    mode: (data.mode as TutorProfile['mode']) ?? 'online',
    bio: (data.bio as string) ?? '',
    location: (data.location as string) ?? '',
    verified: (data.verified as boolean) ?? false,
    verificationStatus: (data.verificationStatus as TutorProfile['verificationStatus']) ?? 'not_started',
    averageRating: Number(data.averageRating) || 0,
    ratingCount: Number(data.ratingCount) || 0,
    availability: (data.availability as TutorProfile['availability']) ?? [],
    credentials: Array.isArray(data.credentials)
      ? (data.credentials as Record<string, unknown>[]).map(mapCredential)
      : [],
    profileViewCount: Number(data.profileViewCount) || 0,
    paymentGcash: (data.paymentGcash as string) ?? '',
    paymentMaya: (data.paymentMaya as string) ?? '',
    bookingTermsAcceptedAt: (data.bookingTermsAcceptedAt as string | null) ?? null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  }
}

export function isTutorProfileComplete(profile: TutorProfile): boolean {
  return profile.subjects.length > 0 && profile.hourlyRate > 0 && profile.bio.trim().length > 0
}

export async function getTutorProfile(uid: string): Promise<TutorProfile | null> {
  const snapshot = await getDoc(doc(db, 'tutors', uid))
  if (!snapshot.exists()) return null
  return mapTutorProfile(snapshot.data(), uid)
}

export type TutorProfileEditableFields = Omit<
  TutorProfile,
  | 'uid'
  | 'verified'
  | 'createdAt'
  | 'updatedAt'
  | 'verificationStatus'
  | 'averageRating'
  | 'ratingCount'
  | 'credentials'
  | 'profilePhotoUrl'
  | 'profilePhotoPending'
  | 'profileViewCount'
  | 'bookingTermsAcceptedAt'
>

export async function saveTutorProfile(
  uid: string,
  data: TutorProfileEditableFields,
): Promise<TutorProfile> {
  const existing = await getTutorProfile(uid)
  const profile: TutorProfile = {
    uid,
    displayName: data.displayName,
    email: data.email,
    gender: data.gender,
    profilePhotoUrl: existing?.profilePhotoUrl ?? null,
    profilePhotoPending: existing?.profilePhotoPending ?? null,
    professionalTitle: data.professionalTitle,
    educationalAttainment: data.educationalAttainment,
    school: data.school,
    degreeProgram: data.degreeProgram,
    yearsOfExperience: data.yearsOfExperience,
    certificationTags: data.certificationTags,
    subjects: data.subjects,
    hourlyRate: data.hourlyRate,
    mode: data.mode,
    bio: data.bio,
    location: data.location,
    verified: existing?.verified ?? false,
    verificationStatus: existing?.verificationStatus ?? 'not_started',
    averageRating: existing?.averageRating ?? 0,
    ratingCount: existing?.ratingCount ?? 0,
    availability: data.availability,
    credentials: existing?.credentials ?? [],
    profileViewCount: existing?.profileViewCount ?? 0,
    paymentGcash: data.paymentGcash,
    paymentMaya: data.paymentMaya,
    bookingTermsAcceptedAt: existing?.bookingTermsAcceptedAt ?? null,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  await setDoc(
    doc(db, 'tutors', uid),
    {
      ...profile,
      createdAt: existing?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )

  return profile
}

export async function acceptTutorBookingTerms(uid: string): Promise<void> {
  await updateDoc(doc(db, 'tutors', uid), {
    bookingTermsAcceptedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  })
}

export async function listTutors(): Promise<TutorProfile[]> {
  const snapshot = await getDocs(collection(db, 'tutors'))
  return snapshot.docs
    .map((docSnap) => mapTutorProfile(docSnap.data(), docSnap.id))
    .filter(isTutorProfileComplete)
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}
