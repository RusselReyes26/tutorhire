import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import type { AppUser, UserRole } from '@/types'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  mapNotificationPreferences,
} from '@/types/notificationPreferences'
import { isSuspendedUntil } from '@/utils/noShowSuspension'
import { clearExpiredStudentSuspension } from './studentSuspension'
import { db } from './firebase'

import { PLATFORM_LEGAL_VERSION } from '@/constants/platformLegal'

export interface CreateUserProfileOptions {
  platformTermsVersion?: string
  platformTermsAcceptedAt?: string
}

export function mapUserProfile(uid: string, data: Record<string, unknown>): AppUser {
  const suspendedUntilMs =
    typeof data.suspendedUntilMs === 'number' && data.suspendedUntilMs > 0
      ? data.suspendedUntilMs
      : null

  return {
    uid,
    email: (data.email as string) ?? '',
    displayName: (data.displayName as string) ?? '',
    photoURL: typeof data.photoURL === 'string' && data.photoURL.trim() ? data.photoURL : null,
    role: (data.role as UserRole) ?? 'student',
    createdAt: (data.createdAt as string) ?? new Date().toISOString(),
    linkedStudentIds: (data.linkedStudentIds as string[] | undefined) ?? undefined,
    linkedParentIds: (data.linkedParentIds as string[] | undefined) ?? undefined,
    parentVerificationStatus: (data.parentVerificationStatus as AppUser['parentVerificationStatus']) ?? undefined,
    suspendedUntilMs,
    noShowSuspensionCount: Number(data.noShowSuspensionCount) || 0,
    lastLoginAt: typeof data.lastLoginAt === 'string' ? data.lastLoginAt : undefined,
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
    platformTermsVersion:
      typeof data.platformTermsVersion === 'string' ? data.platformTermsVersion : null,
    platformTermsAcceptedAt:
      typeof data.platformTermsAcceptedAt === 'string' ? data.platformTermsAcceptedAt : null,
    parentBookingPolicyAcknowledgedAt:
      typeof data.parentBookingPolicyAcknowledgedAt === 'string'
        ? data.parentBookingPolicyAcknowledgedAt
        : null,

    workplaceTutorialCompletedAt: readOptionalTimestampString(data.workplaceTutorialCompletedAt),
    workplaceTutorialVersion:
      typeof data.workplaceTutorialVersion === 'number' && data.workplaceTutorialVersion > 0
        ? data.workplaceTutorialVersion
        : null,
    notificationPreferences: mapNotificationPreferences(data.notificationPreferences),
    showOnlineStatus: data.showOnlineStatus !== false,
    birthdate:
      typeof data.birthdate === 'string' && data.birthdate.trim() ? data.birthdate.trim() : null,
  }
}

function readOptionalTimestampString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString()
    } catch {
      return null
    }
  }
  return null
}

export async function createUserProfile(
  uid: string,
  email: string,
  displayName: string,
  role: UserRole,
  options?: CreateUserProfileOptions,
): Promise<AppUser> {
  const acceptedAt = options?.platformTermsAcceptedAt ?? new Date().toISOString()
  const profile: AppUser = {
    uid,
    email: email.trim().toLowerCase(),
    displayName,
    role,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    suspendedUntilMs: null,
    noShowSuspensionCount: 0,
    platformTermsVersion: options?.platformTermsVersion ?? PLATFORM_LEGAL_VERSION,
    platformTermsAcceptedAt: acceptedAt,
    ...(role === 'parent'
      ? {
          linkedStudentIds: [] as string[],
          parentVerificationStatus: 'not_started' as const,
          notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
        }
      : {}),

    workplaceTutorialCompletedAt: null,
    workplaceTutorialVersion: null,
    showOnlineStatus: true,
  }

  await setDoc(doc(db, 'users', uid), profile)
  return profile
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snapshot = await getDoc(doc(db, 'users', uid))
  if (!snapshot.exists()) return null
  const profile = mapUserProfile(uid, snapshot.data())
  if (profile.suspendedUntilMs && !isSuspendedUntil(profile.suspendedUntilMs)) {
    void clearExpiredStudentSuspension(uid)
    return { ...profile, suspendedUntilMs: null }
  }
  return profile
}

export async function touchLastLogin(uid: string): Promise<void> {
  const ref = doc(db, 'users', uid)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return
  await updateDoc(ref, { lastLoginAt: new Date().toISOString() })
}

export async function updateUserDisplayName(uid: string, displayName: string): Promise<void> {
  await updateUserAccountDetails(uid, { displayName })
}

export async function updateUserAccountDetails(
  uid: string,
  updates: { displayName?: string; photoURL?: string | null },
): Promise<void> {
  const ref = doc(db, 'users', uid)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return

  const payload: Record<string, unknown> = { updatedAt: new Date().toISOString() }
  if (updates.displayName !== undefined) {
    const name = updates.displayName.trim()
    if (!name) throw new Error('Display name is required.')
    if (name.length > 80) throw new Error('Display name must be 80 characters or fewer.')
    payload.displayName = name
  }
  if (updates.photoURL !== undefined) {
    payload.photoURL = updates.photoURL
  }

  await setDoc(ref, payload, { merge: true })
}

export async function acceptPlatformTerms(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    platformTermsVersion: PLATFORM_LEGAL_VERSION,
    platformTermsAcceptedAt: new Date().toISOString(),
  })
}

export async function acknowledgeParentBookingPolicy(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    parentBookingPolicyAcknowledgedAt: new Date().toISOString(),
  })
}

export async function updateUserNotificationPreferences(
  uid: string,
  patch: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  const existing = await getUserProfile(uid)
  const current =
    existing?.notificationPreferences ?? { ...DEFAULT_NOTIFICATION_PREFERENCES }
  const next = { ...current, ...patch }
  await setDoc(
    doc(db, 'users', uid),
    {
      notificationPreferences: next,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  )
  return next
}

export async function updateUserShowOnlineStatus(
  uid: string,
  showOnlineStatus: boolean,
): Promise<boolean> {
  await setDoc(
    doc(db, 'users', uid),
    {
      showOnlineStatus,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  )
  return showOnlineStatus
}

/** Keep a linkable DOB on users/{uid} so verified parents can match without reading students/. */
export async function syncUserBirthdateForLinking(
  uid: string,
  birthdate: string | null | undefined,
): Promise<void> {
  const normalized = typeof birthdate === 'string' ? birthdate.trim() : ''
  await setDoc(
    doc(db, 'users', uid),
    {
      birthdate: normalized || null,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  )
}

/** Read-only listener — used so chats respect another user's online-status preference. */
export function subscribeUserOnlineSharing(
  uid: string,
  onChange: (sharing: boolean) => void,
): () => void {
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange(true)
        return
      }
      onChange(snapshot.data()?.showOnlineStatus !== false)
    },
    () => onChange(true),
  )
}
