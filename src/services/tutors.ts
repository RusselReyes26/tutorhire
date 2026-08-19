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
import type { NotificationPreferences } from '@/types/notificationPreferences'
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  mapNotificationPreferences,
} from '@/types/notificationPreferences'
import type { MeetingPlace } from '@/constants/rosarioLocation'
import { formatRosarioAddress, formatTutorServiceArea, resolveRosarioAddressParts } from '@/utils/rosarioAddress'
import { dedupeAvailabilitySlots } from '@/utils/scheduling'
import { normalizeContactNumberForSave } from '@/utils/contactNumber'
import { normalizeTutorEducationForSave } from '@/utils/tutorEducationValidation'
import { clearExpiredTutorSuspension } from './tutorSuspension'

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

function mapMeetingPlaces(value: unknown): MeetingPlace[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is MeetingPlace => item === 'student_home' || item === 'tutor_home')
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

  const resolved = resolveRosarioAddressParts({
    barangay: data.barangay as string | undefined,
    addressLine: data.addressLine as string | undefined,
    address: (data.location as string) ?? (data.address as string | undefined),
  })
  const serviceBarangays = Array.isArray(data.serviceBarangays)
    ? (data.serviceBarangays as string[]).filter(Boolean)
    : []
  const meetingPlaces = mapMeetingPlaces(data.meetingPlaces)
  const profileBase = {
    barangay: resolved.barangay,
    addressLine: resolved.addressLine,
    serviceBarangays,
    meetingPlaces,
  }

  return {
    uid,
    displayName: (data.displayName as string) ?? '',
    email: (data.email as string) ?? '',
    gender: mapGender(data.gender),
    birthdate: typeof data.birthdate === 'string' ? data.birthdate.trim() : '',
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
    phone: typeof data.phone === 'string' ? normalizeContactNumberForSave(data.phone) : '',
    location:
      (data.location as string)?.trim() ||
      formatTutorServiceArea({ serviceBarangays }) ||
      formatRosarioAddress(resolved.barangay, resolved.addressLine),
    ...profileBase,
    verified: (data.verified as boolean) ?? false,
    verificationStatus: (data.verificationStatus as TutorProfile['verificationStatus']) ?? 'not_started',
    averageRating: Number(data.averageRating) || 0,
    ratingCount: Number(data.ratingCount) || 0,
    availability: dedupeAvailabilitySlots(
      (data.availability as TutorProfile['availability']) ?? [],
    ),
    credentials: Array.isArray(data.credentials)
      ? (data.credentials as Record<string, unknown>[]).map(mapCredential)
      : [],
    profileViewCount: Number(data.profileViewCount) || 0,
    paymentGcash: (data.paymentGcash as string) ?? '',
    paymentMaya: (data.paymentMaya as string) ?? '',
    bookingTermsAcceptedAt: (data.bookingTermsAcceptedAt as string | null) ?? null,
    notificationPreferences: mapNotificationPreferences(data.notificationPreferences),
    suspendedUntilMs:
      typeof data.suspendedUntilMs === 'number' && data.suspendedUntilMs > 0
        ? data.suspendedUntilMs
        : null,
    noShowSuspensionCount: Number(data.noShowSuspensionCount) || 0,
    lastSuspensionAt: typeof data.lastSuspensionAt === 'string' ? data.lastSuspensionAt : null,
    lastSuspensionBy: typeof data.lastSuspensionBy === 'string' ? data.lastSuspensionBy : null,
    lastSuspensionReason:
      typeof data.lastSuspensionReason === 'string' ? data.lastSuspensionReason : null,
    lastSuspensionNote:
      typeof data.lastSuspensionNote === 'string' ? data.lastSuspensionNote : null,
    permanentlyBanned: data.permanentlyBanned === true,
    bannedAt: typeof data.bannedAt === 'string' ? data.bannedAt : null,
    bannedBy: typeof data.bannedBy === 'string' ? data.bannedBy : null,
    banReason: typeof data.banReason === 'string' ? data.banReason : null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    demoAccount: data.demoAccount === true,
  }
}

export function isTutorProfileComplete(profile: TutorProfile): boolean {
  const hasBasics =
    profile.subjects.length > 0 &&
    profile.hourlyRate > 0 &&
    profile.bio.trim().length > 0 &&
    profile.barangay.trim().length > 0 &&
    profile.addressLine.trim().length > 0

  if (!hasBasics) return false

  if (profile.mode === 'online') return true

  return profile.serviceBarangays.length > 0 && profile.meetingPlaces.length > 0
}

export function buildDefaultTutorProfile(
  uid: string,
  displayName: string,
  email: string,
): TutorProfile {
  const now = new Date().toISOString()
  return {
    uid,
    displayName,
    email,
    gender: '',
    birthdate: '',
    profilePhotoUrl: null,
    profilePhotoPending: null,
    professionalTitle: '',
    educationalAttainment: '',
    school: '',
    degreeProgram: '',
    yearsOfExperience: 0,
    certificationTags: [],
    subjects: [],
    hourlyRate: 0,
    mode: 'online',
    bio: '',
    phone: '',
    location: '',
    barangay: '',
    addressLine: '',
    serviceBarangays: [],
    meetingPlaces: [],
    verified: false,
    verificationStatus: 'not_started',
    averageRating: 0,
    ratingCount: 0,
    availability: [],
    credentials: [],
    profileViewCount: 0,
    paymentGcash: '',
    paymentMaya: '',
    bookingTermsAcceptedAt: null,
    notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    suspendedUntilMs: null,
    noShowSuspensionCount: 0,
    lastSuspensionAt: null,
    lastSuspensionBy: null,
    lastSuspensionReason: null,
    createdAt: now,
    updatedAt: now,
    demoAccount: false,
  }
}

export async function ensureTutorProfileRecord(
  uid: string,
  displayName: string,
  email: string,
  patch?: { gender?: TutorProfile['gender']; birthdate?: string },
): Promise<TutorProfile> {
  const existing = await getTutorProfile(uid)
  if (existing) {
    if (patch?.gender && patch.gender !== existing.gender) {
      await updateDoc(doc(db, 'tutors', uid), {
        gender: patch.gender,
        updatedAt: serverTimestamp(),
      })
      return { ...existing, gender: patch.gender }
    }
    return existing
  }

  const profile = buildDefaultTutorProfile(uid, displayName, email)
  if (patch?.gender) profile.gender = patch.gender
  if (patch?.birthdate?.trim()) profile.birthdate = patch.birthdate.trim()

  await setDoc(
    doc(db, 'tutors', uid),
    {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )

  return profile
}

export async function getTutorProfile(uid: string): Promise<TutorProfile | null> {
  const snapshot = await getDoc(doc(db, 'tutors', uid))
  if (!snapshot.exists()) return null
  const profile = mapTutorProfile(snapshot.data(), uid)
  if (profile.suspendedUntilMs && profile.suspendedUntilMs <= Date.now()) {
    void clearExpiredTutorSuspension(uid)
    return { ...profile, suspendedUntilMs: null }
  }
  return profile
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
  | 'suspendedUntilMs'
  | 'noShowSuspensionCount'
  | 'location'
  | 'birthdate'
  | 'notificationPreferences'
>

export async function saveTutorProfile(
  uid: string,
  data: TutorProfileEditableFields,
): Promise<TutorProfile> {
  const existing = await getTutorProfile(uid)
  const location =
    formatTutorServiceArea({ serviceBarangays: data.serviceBarangays }) ||
    formatRosarioAddress(data.barangay, data.addressLine)

  const predefinedCerts = new Set(
    ['Licensed Professional Teacher (LPT)', 'TESOL', 'TEFL', 'NC III', 'Board Exam Passer', 'IELTS'],
  )
  const selectedPredefined = data.certificationTags.filter((t) => predefinedCerts.has(t))
  const customOther =
    data.certificationTags.find((t) => !predefinedCerts.has(t))?.trim() ?? ''

  const education = normalizeTutorEducationForSave({
    educationalAttainment: data.educationalAttainment,
    degreeProgram: data.degreeProgram,
    certificationTags: selectedPredefined,
    otherCertification: customOther,
  })

  const profile: TutorProfile = {
    uid,
    displayName: data.displayName,
    email: data.email,
    gender: data.gender,
    birthdate: existing?.birthdate?.trim() ? existing.birthdate.trim() : '',
    profilePhotoUrl: existing?.profilePhotoUrl ?? null,
    profilePhotoPending: existing?.profilePhotoPending ?? null,
    professionalTitle: data.professionalTitle,
    educationalAttainment: data.educationalAttainment,
    school: data.school,
    degreeProgram: education.degreeProgram,
    yearsOfExperience: data.yearsOfExperience,
    certificationTags: education.certificationTags,
    subjects: data.subjects,
    hourlyRate: data.hourlyRate,
    mode: data.mode,
    bio: data.bio,
    phone: normalizeContactNumberForSave(data.phone ?? ''),
    location,
    barangay: data.barangay,
    addressLine: data.addressLine,
        serviceBarangays: data.mode === 'online' ? [] : data.serviceBarangays,
        meetingPlaces: data.mode === 'online' ? [] : data.meetingPlaces,
    verified: existing?.verified ?? false,
    verificationStatus: existing?.verificationStatus ?? 'not_started',
    averageRating: existing?.averageRating ?? 0,
    ratingCount: existing?.ratingCount ?? 0,
    availability: dedupeAvailabilitySlots(data.availability),
    credentials: existing?.credentials ?? [],
    profileViewCount: existing?.profileViewCount ?? 0,
    paymentGcash: data.paymentGcash,
    paymentMaya: data.paymentMaya,
    bookingTermsAcceptedAt: existing?.bookingTermsAcceptedAt ?? null,
    notificationPreferences:
      existing?.notificationPreferences ?? { ...DEFAULT_NOTIFICATION_PREFERENCES },
    suspendedUntilMs: existing?.suspendedUntilMs ?? null,
    noShowSuspensionCount: existing?.noShowSuspensionCount ?? 0,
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

export async function updateTutorNotificationPreferences(
  uid: string,
  patch: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  const existing = await getTutorProfile(uid)
  const current =
    existing?.notificationPreferences ?? { ...DEFAULT_NOTIFICATION_PREFERENCES }
  const next = { ...current, ...patch }
  await setDoc(
    doc(db, 'tutors', uid),
    {
      notificationPreferences: next,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
  return next
}

export async function listTutors(): Promise<TutorProfile[]> {
  const snapshot = await getDocs(collection(db, 'tutors'))
  return snapshot.docs
    .map((docSnap) => mapTutorProfile(docSnap.data(), docSnap.id))
    .filter(isTutorProfileComplete)
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}
