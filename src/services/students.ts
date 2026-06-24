import { updateProfile } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import type {
  StudentNotificationPreferences,
  StudentProfile,
  UpdateStudentProfileInput,
} from '@/types/student'
import { auth } from './firebase'
import { db } from './firebase'
import { updateUserDisplayName } from './users'
import { computeRequiresParentGuardian } from '@/utils/studentSafety'

function birthYearFromBirthdate(birthdate: string): number | null {
  const trimmed = birthdate.trim()
  if (!trimmed) return null
  const year = Number(trimmed.slice(0, 4))
  return Number.isFinite(year) && year > 1900 ? year : null
}

const COLLECTION = 'students'

export const DEFAULT_NOTIFICATION_PREFERENCES: StudentNotificationPreferences = {
  emailBooking: true,
  emailMessage: true,
  emailAssignment: true,
  emailMarketing: false,
  pushBooking: true,
  pushMessage: true,
  pushAssignment: false,
  pushMarketing: false,
  pushReminder: true,
}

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

function mapNotificationPreferences(
  data: Record<string, unknown> | undefined,
): StudentNotificationPreferences {
  const prefs = (data?.notificationPreferences as Record<string, unknown> | undefined) ?? data
  return {
    emailBooking:
      typeof prefs?.emailBooking === 'boolean'
        ? prefs.emailBooking
        : DEFAULT_NOTIFICATION_PREFERENCES.emailBooking,
    emailMessage:
      typeof prefs?.emailMessage === 'boolean'
        ? prefs.emailMessage
        : DEFAULT_NOTIFICATION_PREFERENCES.emailMessage,
    emailAssignment:
      typeof prefs?.emailAssignment === 'boolean'
        ? prefs.emailAssignment
        : DEFAULT_NOTIFICATION_PREFERENCES.emailAssignment,
    emailMarketing:
      typeof prefs?.emailMarketing === 'boolean'
        ? prefs.emailMarketing
        : DEFAULT_NOTIFICATION_PREFERENCES.emailMarketing,
    pushBooking:
      typeof prefs?.pushBooking === 'boolean'
        ? prefs.pushBooking
        : DEFAULT_NOTIFICATION_PREFERENCES.pushBooking,
    pushMessage:
      typeof prefs?.pushMessage === 'boolean'
        ? prefs.pushMessage
        : DEFAULT_NOTIFICATION_PREFERENCES.pushMessage,
    pushAssignment:
      typeof prefs?.pushAssignment === 'boolean'
        ? prefs.pushAssignment
        : DEFAULT_NOTIFICATION_PREFERENCES.pushAssignment,
    pushMarketing:
      typeof prefs?.pushMarketing === 'boolean'
        ? prefs.pushMarketing
        : DEFAULT_NOTIFICATION_PREFERENCES.pushMarketing,
    pushReminder:
      typeof prefs?.pushReminder === 'boolean'
        ? prefs.pushReminder
        : DEFAULT_NOTIFICATION_PREFERENCES.pushReminder,
  }
}

function mapStudentProfile(id: string, data: Record<string, unknown>): StudentProfile {
  return {
    uid: id,
    email: (data.email as string) ?? '',
    firstName: (data.firstName as string) ?? 'Student',
    lastName: (data.lastName as string) ?? '',
    phone: (data.phone as string) ?? '',
    address: (data.address as string) ?? '',
    grade: (data.grade as string) ?? 'Grade 10',
    school: (data.school as string) ?? '',
    gender: (data.gender as string) ?? 'Prefer not to say',
    birthdate: (data.birthdate as string) ?? '',
    birthYear: data.birthYear != null ? Number(data.birthYear) : birthYearFromBirthdate((data.birthdate as string) ?? ''),
    bio: (data.bio as string) ?? '',
    avatarUrl: (data.avatarUrl as string | null) ?? null,
    location: (data.location as string) ?? 'Rosario, Batangas',
    notificationPreferences: mapNotificationPreferences(data),
    requiresParentGuardian:
      typeof data.requiresParentGuardian === 'boolean'
        ? data.requiresParentGuardian
        : computeRequiresParentGuardian((data.birthdate as string) ?? ''),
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
    grade: 'Grade 10',
    school: '',
    gender: 'Prefer not to say',
    birthdate: '',
    birthYear: null,
    bio: '',
    avatarUrl: null,
    location: 'Rosario, Batangas',
    notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    requiresParentGuardian: true,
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

export async function saveStudentHomeAddress(studentId: string, address: string): Promise<void> {
  const trimmed = address.trim()
  if (!trimmed) throw new Error('Home address is required.')

  const ref = doc(db, COLLECTION, studentId)
  const snapshot = await getDoc(ref)

  if (snapshot.exists()) {
    await setDoc(
      ref,
      {
        address: trimmed,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
    return
  }

  await setDoc(ref, {
    address: trimmed,
    updatedAt: serverTimestamp(),
  })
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
  const initial = {
    ...defaultStudentProfile(uid, email, displayName),
    ...legacyProfile,
    notificationPreferences: {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...legacyNotif,
    },
  }

  await setDoc(ref, {
    ...initial,
    requiresParentGuardian: computeRequiresParentGuardian(initial.birthdate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  const created = await getStudentProfile(uid)
  return created ?? initial
}

export async function updateStudentProfile(
  uid: string,
  input: UpdateStudentProfileInput,
): Promise<StudentProfile> {
  const current = await getStudentProfile(uid)
  if (!current) throw new Error('Student profile not found.')

  const next: StudentProfile = {
    ...current,
    ...input,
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
      grade: next.grade,
      school: next.school,
      gender: next.gender,
      birthdate: next.birthdate,
      birthYear: birthYearFromBirthdate(next.birthdate),
      bio: next.bio,
      avatarUrl: next.avatarUrl,
      location: next.location,
      notificationPreferences: next.notificationPreferences,
      requiresParentGuardian: computeRequiresParentGuardian(next.birthdate),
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
