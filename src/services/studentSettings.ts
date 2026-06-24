import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import {
  DEFAULT_STUDENT_SETTINGS,
  readStudentSettings,
  writeStudentSettings,
  type FontSizeOption,
  type ProfileVisibility,
  type StudentAppSettings,
} from '@/utils/studentSettings'
import { db } from './firebase'

export type StudentTheme = 'dark' | 'light'

export interface StudentSettingsFirestore extends StudentAppSettings {
  theme: StudentTheme
  sidebarCollapsed: boolean
  updatedAt?: string
}

const COLLECTION = 'studentSettings'
const THEME_KEY = 'tutorhire-theme'
const SIDEBAR_COLLAPSED_KEY = 'tutorhire-student-sidebar-collapsed'

function readLocalTheme(): StudentTheme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function readLocalSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

function writeLocalAppearance(theme: StudentTheme, sidebarCollapsed: boolean): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed))
  } catch {
    /* ignore */
  }
}

function cachePrivacySettings(uid: string, settings: StudentAppSettings): void {
  writeStudentSettings(uid, settings)
}

function mapFirestoreSettings(data: Record<string, unknown>): StudentSettingsFirestore {
  const fontSize = data.fontSize as FontSizeOption | undefined
  const profileVisibility = data.profileVisibility as ProfileVisibility | undefined

  return {
    fontSize: fontSize ?? DEFAULT_STUDENT_SETTINGS.fontSize,
    profileVisibility: profileVisibility ?? DEFAULT_STUDENT_SETTINGS.profileVisibility,
    showProgressToTutors:
      typeof data.showProgressToTutors === 'boolean'
        ? data.showProgressToTutors
        : DEFAULT_STUDENT_SETTINGS.showProgressToTutors,
    showOnlineStatus:
      typeof data.showOnlineStatus === 'boolean'
        ? data.showOnlineStatus
        : DEFAULT_STUDENT_SETTINGS.showOnlineStatus,
    showRatings:
      typeof data.showRatings === 'boolean'
        ? data.showRatings
        : DEFAULT_STUDENT_SETTINGS.showRatings,
    theme: data.theme === 'light' ? 'light' : 'dark',
    sidebarCollapsed: data.sidebarCollapsed === true,
    updatedAt:
      typeof data.updatedAt === 'string'
        ? data.updatedAt
        : data.updatedAt && typeof data.updatedAt === 'object' && 'toDate' in data.updatedAt
          ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
          : undefined,
  }
}

export function defaultStudentSettings(uid: string): StudentSettingsFirestore {
  const cached = readStudentSettings(uid)
  return {
    ...cached,
    theme: readLocalTheme(),
    sidebarCollapsed: readLocalSidebarCollapsed(),
  }
}

export async function ensureStudentSettings(uid: string): Promise<StudentSettingsFirestore> {
  const ref = doc(db, COLLECTION, uid)
  const snapshot = await getDoc(ref)

  if (snapshot.exists()) {
    const settings = mapFirestoreSettings(snapshot.data())
    cachePrivacySettings(uid, settings)
    writeLocalAppearance(settings.theme, settings.sidebarCollapsed)
    return settings
  }

  const initial = defaultStudentSettings(uid)
  await setDoc(
    ref,
    {
      fontSize: initial.fontSize,
      profileVisibility: initial.profileVisibility,
      showProgressToTutors: initial.showProgressToTutors,
      showOnlineStatus: initial.showOnlineStatus,
      showRatings: initial.showRatings,
      theme: initial.theme,
      sidebarCollapsed: initial.sidebarCollapsed,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
  cachePrivacySettings(uid, initial)
  writeLocalAppearance(initial.theme, initial.sidebarCollapsed)
  return initial
}

export async function getStudentSettings(uid: string): Promise<StudentSettingsFirestore> {
  const ref = doc(db, COLLECTION, uid)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return ensureStudentSettings(uid)
  const settings = mapFirestoreSettings(snapshot.data())
  cachePrivacySettings(uid, settings)
  return settings
}

export async function updateStudentSettings(
  uid: string,
  patch: Partial<StudentSettingsFirestore>,
): Promise<StudentSettingsFirestore> {
  const current = await getStudentSettings(uid)
  const next: StudentSettingsFirestore = { ...current, ...patch }

  await setDoc(
    doc(db, COLLECTION, uid),
    {
      fontSize: next.fontSize,
      profileVisibility: next.profileVisibility,
      showProgressToTutors: next.showProgressToTutors,
      showOnlineStatus: next.showOnlineStatus,
      showRatings: next.showRatings,
      theme: next.theme,
      sidebarCollapsed: next.sidebarCollapsed,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )

  cachePrivacySettings(uid, next)
  writeLocalAppearance(next.theme, next.sidebarCollapsed)

  return next
}

/** Read-only listener — never creates a document (safe for other users' UIDs). */
export function subscribeStudentOnlineSharing(
  uid: string,
  onChange: (sharing: boolean) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, COLLECTION, uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange(true)
        return
      }
      onChange(mapFirestoreSettings(snapshot.data()).showOnlineStatus)
    },
    () => onChange(true),
  )
}

export function subscribeStudentSettings(
  uid: string,
  onChange: (settings: StudentSettingsFirestore) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, COLLECTION, uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        void ensureStudentSettings(uid).then(onChange)
        return
      }
      const settings = mapFirestoreSettings(snapshot.data())
      cachePrivacySettings(uid, settings)
      writeLocalAppearance(settings.theme, settings.sidebarCollapsed)
      onChange(settings)
    },
    (error) => onError?.(error),
  )
}
