import { updateProfile } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import type {
  StudentNotificationPreferences,
  StudentProfile,
  UpdateStudentProfileInput,
} from '@/types/student'
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  mapNotificationPreferences,
} from '@/types/notificationPreferences'
import { auth } from './firebase'
import { db } from './firebase'
import { updateUserDisplayName } from './users'
import {
  computeRequiresParentGuardian,
  computeRequiresTeenParentConsent,
  normalizeStudentBirthdate,
} from '@/utils/studentSafety'
import { formatRosarioAddress, resolveRosarioAddressParts } from '@/utils/rosarioAddress'

function birthYearFromBirthdate(birthdate: string): number | null {
  const normalized = normalizeStudentBirthdate(birthdate)
  if (!normalized) return null
  const year = Number(normalized.slice(0, 4))
  return Number.isFinite(year) && year > 1900 ? year : null
}

const COLLECTION = 'students'

export { DEFAULT_NOTIFICATION_PREFERENCES }

function profileStorageKey(uid: string): string {
  return `tutorhire-student-profile-${uid}`
}

function notifStorageKey(uid: string): string {
  return `tutorhire-student-notif-${uid}`
}

function splitName(displayName: string): { firstName: string; lastName: string } {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: 'Student', lastName: '' }
  if (parts.length === 1) return { firstName: parts[0], lastName: '' }
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') }
}

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapStudentNotificationPreferences(
  data: Record<string, unknown> | undefined,
): StudentNotificationPreferences {
  const prefs = (data?.notificationPreferences as Record<string, unknown> | undefined) ?? data
  return mapNotificationPreferences(prefs)
}

function mapStudentProfile(id: string, data: Record<string, unknown>): StudentProfile {
  const resolved = resolveRosarioAddressParts({
    barangay: data.barangay as string | undefined,
    addressLine: data.addressLine as string | undefined,
    address: data.address as string | undefined,
  })
  const barangay = resolved.barangay
  const addressLine = resolved.addressLine
  const address = formatRosarioAddress(barangay, addressLine) || ((data.address as string) ?? '')

  return {
    uid: id,
    email: (data.email as string) ?? '',
    firstName: (data.firstName as string) ?? 'Student',
    lastName: (data.lastName as string) ?? '',
    phone: typeof data.phone === 'string' ? data.phone.replace(/\D/g, '') : '',
    address,
    barangay,
    addressLine,
    grade: (data.grade as string) ?? 'Grade 10',
    school: (data.school as string) ?? '',
    gender: (data.gender as string) ?? 'Prefer not to say',
    birthdate: (data.birthdate as string) ?? '',
    birthYear: data.birthYear != null ? Number(data.birthYear) : birthYearFromBirthdate((data.birthdate as string) ?? ''),
    bio: (data.bio as string) ?? '',
    avatarUrl: (data.avatarUrl as string | null) ?? null,
    location: (data.location as string) ?? 'Rosario, Batangas',
    notificationPreferences: mapStudentNotificationPreferences(data),
    requiresParentGuardian:
      typeof data.requiresParentGuardian === 'boolean'
        ? data.requiresParentGuardian
        : computeRequiresParentGuardian((data.birthdate as string) ?? ''),
    requiresTeenParentConsent:
      typeof data.requiresTeenParentConsent === 'boolean'
        ? data.requiresTeenParentConsent
        : computeRequiresTeenParentConsent((data.birthdate as string) ?? ''),
    parentConsentAcceptedAt: (data.parentConsentAcceptedAt as string | null) ?? null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  }
}

function defaultStudentProfile(uid: string, email: string, displayName: string): StudentProfile {
  const { firstName, lastName } = splitName(displayName)
  const now = new Date().toISOString()
  return {
    uid,
    email: email.trim().toLowerCase(),
    firstName,
    lastName,
    phone: '',
    address: '',
    barangay: '',
    addressLine: '',
    grade: 'Grade 10',
    school: '',
    gender: 'Prefer not to say',
    birthdate: '',
    birthYear: null,
    requiresParentGuardian: false,
    requiresTeenParentConsent: false,
    parentConsentAcceptedAt: null,
    bio: '',
    avatarUrl: null,
    location: 'Rosario, Batangas',
    notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    createdAt: now,
    updatedAt: now,
  }
}

function readLegacyLocalProfile(uid: string): Partial<StudentProfile> | null {
  try {
    const raw = localStorage.getItem(profileStorageKey(uid))
    if (!raw) return null
    const data = JSON.parse(raw) as Record<string, unknown>
    return {
      firstName: data.firstName as string | undefined,
      lastName: data.lastName as string | undefined,
      phone: data.phone as string | undefined,
      address: data.address as string | undefined,
      barangay: data.barangay as string | undefined,
      addressLine: data.addressLine as string | undefined,
      grade: data.grade as string | undefined,
      school: data.school as string | undefined,
      gender: data.gender as string | undefined,
      birthdate: data.birthdate as string | undefined,
      bio: data.bio as string | undefined,
    }
  } catch {
    return null
  }
}

function readLegacyLocalNotif(uid: string): Partial<StudentNotificationPreferences> | null {
  try {
    const raw = localStorage.getItem(notifStorageKey(uid))
    if (!raw) return null
    return JSON.parse(raw) as Partial<StudentNotificationPreferences>
  } catch {
    return null
  }
}

function cacheStudentProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(
      profileStorageKey(profile.uid),
      JSON.stringify({
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
        barangay: profile.barangay,
        addressLine: profile.addressLine,
        grade: profile.grade,
        school: profile.school,
        gender: profile.gender,
        birthdate: profile.birthdate,
        bio: profile.bio,
      }),
    )
    localStorage.setItem(
      notifStorageKey(profile.uid),
      JSON.stringify(profile.notificationPreferences),
    )
  } catch {
    /* ignore */
  }
}

export async function saveStudentRosarioAddress(
  studentId: string,
  barangay: string,
  addressLine: string,
): Promise<void> {
  const trimmedBarangay = barangay.trim()
  const trimmedLine = addressLine.trim()
  if (!trimmedBarangay || !trimmedLine) {
    throw new Error('Barangay and street details are required.')
  }

  const address = formatRosarioAddress(trimmedBarangay, trimmedLine)
  const ref = doc(db, COLLECTION, studentId)
  const snapshot = await getDoc(ref)

  const payload = {
    barangay: trimmedBarangay,
    addressLine: trimmedLine,
    address,
    updatedAt: serverTimestamp(),
  }

  if (snapshot.exists()) {
    await setDoc(ref, payload, { merge: true })
    return
  }

  await setDoc(ref, payload)
}

/** @deprecated Use saveStudentRosarioAddress */
export async function saveStudentHomeAddress(studentId: string, address: string): Promise<void> {
  const resolved = resolveRosarioAddressParts({ address })
  await saveStudentRosarioAddress(studentId, resolved.barangay, resolved.addressLine || address)
}

export async function syncStudentGuardianFields(studentId: string): Promise<void> {
  const ref = doc(db, COLLECTION, studentId)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return

  const data = snapshot.data()
  const rawBirthdate = String(data.birthdate ?? '').trim()
  const birthdate = normalizeStudentBirthdate(rawBirthdate) || rawBirthdate
  const birthYear = birthYearFromBirthdate(birthdate)
  const requiresParentGuardian = computeRequiresParentGuardian(birthdate)
  const requiresTeenParentConsent = computeRequiresTeenParentConsent(birthdate)

  // Always rewrite guardian flags before booking so rules never see stale minor flags.
  // Birthdate itself is permanent after signup/eligibility — never rewrite it here.
  await setDoc(
    ref,
    {
      birthYear: birthYear ?? null,
      requiresParentGuardian,
      requiresTeenParentConsent,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function getStudentProfile(uid: string): Promise<StudentProfile | null> {
  const snapshot = await getDoc(doc(db, COLLECTION, uid))
  if (!snapshot.exists()) return null
  const profile = mapStudentProfile(snapshot.id, snapshot.data())
  cacheStudentProfile(profile)
  return profile
}

export async function ensureStudentProfile(
  uid: string,
  email: string,
  displayName: string,
  registration?: {
    birthdate: string
    parentConsentAcceptedAt?: string | null
  },
): Promise<StudentProfile> {
  const ref = doc(db, COLLECTION, uid)
  const snapshot = await getDoc(ref)

  if (snapshot.exists()) {
    const profile = mapStudentProfile(snapshot.id, snapshot.data())
    cacheStudentProfile(profile)
    return profile
  }

  const legacyProfile = readLegacyLocalProfile(uid)
  const legacyNotif = readLegacyLocalNotif(uid)
  const birthdate = registration?.birthdate ?? legacyProfile?.birthdate ?? ''
  const initial = {
    ...defaultStudentProfile(uid, email, displayName),
    ...legacyProfile,
    birthdate,
    birthYear: birthYearFromBirthdate(birthdate),
    requiresParentGuardian: computeRequiresParentGuardian(birthdate),
    requiresTeenParentConsent: computeRequiresTeenParentConsent(birthdate),
    parentConsentAcceptedAt: registration?.parentConsentAcceptedAt ?? null,
    notificationPreferences: {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...legacyNotif,
    },
  }

  await setDoc(ref, {
    ...initial,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  const created = await getStudentProfile(uid)
  return created ?? initial
}

export async function completeStudentEligibilitySetup(
  uid: string,
  input: {
    birthdate: string
    parentConsentAccepted?: boolean
  },
): Promise<StudentProfile> {
  const current = await getStudentProfile(uid)
  if (current?.birthdate?.trim()) {
    throw new Error(
      'Birth date is already set and cannot be changed. Contact support only if it was entered incorrectly on a new account.',
    )
  }

  const birthdate = input.birthdate.trim()
  const requiresTeenParentConsent = computeRequiresTeenParentConsent(birthdate)
  if (requiresTeenParentConsent && !input.parentConsentAccepted) {
    throw new Error('Parental permission confirmation is required for students aged 15–17.')
  }

  const parentConsentAcceptedAt =
    requiresTeenParentConsent && input.parentConsentAccepted ? new Date().toISOString() : null

  return updateStudentProfile(uid, {
    birthdate,
    parentConsentAcceptedAt,
  })
}

export async function updateStudentProfile(
  uid: string,
  input: UpdateStudentProfileInput,
): Promise<StudentProfile> {
  const current = await getStudentProfile(uid)
  if (!current) throw new Error('Student profile not found.')

  const nextBarangay = input.barangay ?? current.barangay
  const nextAddressLine = input.addressLine ?? current.addressLine
  const nextAddress =
    input.address ?? (formatRosarioAddress(nextBarangay, nextAddressLine) || current.address)

  // Birth date is permanent once set (signup / eligibility). Existing values stay as-is.
  const lockedBirthdate = Boolean(current.birthdate?.trim())
  if (lockedBirthdate && input.birthdate !== undefined) {
    const incoming = String(input.birthdate).trim()
    const existing = current.birthdate.trim()
    if (incoming && incoming !== existing) {
      throw new Error('Birth date cannot be changed after it is set.')
    }
  }
  const nextBirthdate = lockedBirthdate
    ? current.birthdate
    : (input.birthdate ?? current.birthdate)
  const nextConsentAt =
    input.parentConsentAcceptedAt !== undefined
      ? input.parentConsentAcceptedAt
      : current.parentConsentAcceptedAt ?? null

  const next: StudentProfile = {
    ...current,
    ...input,
    phone:
      input.phone !== undefined
        ? String(input.phone).replace(/\D/g, '').slice(0, 15)
        : current.phone,
    birthdate: nextBirthdate,
    parentConsentAcceptedAt: nextConsentAt,
    barangay: nextBarangay,
    addressLine: nextAddressLine,
    address: nextAddress,
    notificationPreferences: input.notificationPreferences
      ? { ...current.notificationPreferences, ...input.notificationPreferences }
      : current.notificationPreferences,
    updatedAt: new Date().toISOString(),
  }

  await setDoc(
    doc(db, COLLECTION, uid),
    {
      firstName: next.firstName,
      lastName: next.lastName,
      phone: next.phone,
      address: next.address,
      barangay: next.barangay,
      addressLine: next.addressLine,
      grade: next.grade,
      school: next.school,
      gender: next.gender,
      birthdate: next.birthdate,
      birthYear: birthYearFromBirthdate(next.birthdate),
      requiresParentGuardian: computeRequiresParentGuardian(next.birthdate),
      requiresTeenParentConsent: computeRequiresTeenParentConsent(next.birthdate),
      parentConsentAcceptedAt: next.parentConsentAcceptedAt,
      bio: next.bio,
      avatarUrl: next.avatarUrl,
      location: next.location,
      notificationPreferences: next.notificationPreferences,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )

  const displayName = `${next.firstName} ${next.lastName}`.trim() || current.firstName
  await updateUserDisplayName(uid, displayName)
  if (auth.currentUser?.uid === uid) {
    await updateProfile(auth.currentUser, { displayName })
  }

  const saved = await getStudentProfile(uid)
  if (!saved) throw new Error('Failed to save student profile.')
  cacheStudentProfile(saved)
  return saved
}

export async function updateStudentNotificationPreferences(
  uid: string,
  patch: Partial<StudentNotificationPreferences>,
): Promise<StudentProfile> {
  return updateStudentProfile(uid, { notificationPreferences: patch })
}

export function studentDisplayName(profile: StudentProfile): string {
  return `${profile.firstName} ${profile.lastName}`.trim() || profile.firstName
}
