import { doc, getDoc, setDoc } from 'firebase/firestore'
import type { AppUser, UserRole } from '@/types'
import { db } from './firebase'

export async function createUserProfile(
  uid: string,
  email: string,
  displayName: string,
  role: UserRole,
): Promise<AppUser> {
  const profile: AppUser = {
    uid,
    email: email.trim().toLowerCase(),
    displayName,
    role,
    createdAt: new Date().toISOString(),
    ...(role === 'parent' ? { linkedStudentIds: [] as string[] } : {}),
  }

  await setDoc(doc(db, 'users', uid), profile)
  return profile
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snapshot = await getDoc(doc(db, 'users', uid))
  if (!snapshot.exists()) return null
  return snapshot.data() as AppUser
}

export async function updateUserDisplayName(uid: string, displayName: string): Promise<void> {
  const ref = doc(db, 'users', uid)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return
  await setDoc(ref, { displayName, updatedAt: new Date().toISOString() }, { merge: true })
}
