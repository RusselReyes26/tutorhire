import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { setTutorVerified } from '@/services/admin'
import { db } from './firebase'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { isAccountPermanentlyBanned } from '@/utils/accountDiscipline'

export async function applyPermanentAccountBan(
  user: AppUser,
  _tutor: TutorProfile | undefined,
  adminId: string,
  reason: string,
): Promise<{ summary: string }> {
  if (user.role === 'admin') {
    throw new Error('Admin accounts cannot be banned.')
  }

  const note = reason.trim()
  if (!note) throw new Error('A ban reason is required.')
  const startedAt = new Date().toISOString()

  await updateDoc(doc(db, 'users', user.uid), {
    permanentlyBanned: true,
    bannedAt: startedAt,
    bannedBy: adminId,
    banReason: note,
    updatedAt: serverTimestamp(),
  })

  if (user.role === 'tutor') {
    await updateDoc(doc(db, 'tutors', user.uid), {
      permanentlyBanned: true,
      bannedAt: startedAt,
      bannedBy: adminId,
      banReason: note,
      verified: false,
      updatedAt: serverTimestamp(),
    })
    await setTutorVerified(user.uid, false)
  }

  return {
    summary: `${user.displayName}'s account has been permanently banned.`,
  }
}

export async function liftPermanentAccountBan(
  user: AppUser,
  tutor?: TutorProfile,
): Promise<void> {
  if (!isAccountPermanentlyBanned(user, tutor)) return

  await updateDoc(doc(db, 'users', user.uid), {
    permanentlyBanned: false,
    bannedAt: null,
    bannedBy: null,
    banReason: null,
    updatedAt: serverTimestamp(),
  })

  if (user.role === 'tutor') {
    await updateDoc(doc(db, 'tutors', user.uid), {
      permanentlyBanned: false,
      bannedAt: null,
      bannedBy: null,
      banReason: null,
      updatedAt: serverTimestamp(),
    })
  }
}
