import { doc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

/**
 * Content version written when the tutorial is completed (for analytics / support).
 * Does NOT re-open the modal for accounts that already finished onboarding.
 */
export const WORKPLACE_TUTORIAL_VERSION = 2

/**
 * Workplace tutorial is a one-time onboarding helper for student/parent/tutor dashboards.
 *
 * Auto-show rules:
 * - Show once on first dashboard visit after account creation
 * - Never auto-show again after dismiss/complete
 * - Settings "Replay" sets a one-shot session flag only (does not reset completion)
 *
 * Completion is stored on the user profile and mirrored in localStorage so the modal
 * stays dismissed when routes remount the role layout (e.g. /tutors, /messages).
 */
function localStorageKey(uid: string): string {
  return `tutorhire-workplace-tutorial-seen:${uid}`
}

function localVersionKey(uid: string): string {
  return `tutorhire-workplace-tutorial-version:${uid}`
}

function forceReplayKey(uid: string): string {
  return `tutorhire-workplace-tutorial-force:${uid}`
}

export function isWorkplaceTutorialSeenLocally(uid: string): boolean {
  try {
    return localStorage.getItem(localStorageKey(uid)) === '1'
  } catch {
    return false
  }
}

export function markWorkplaceTutorialSeenLocally(uid: string): void {
  try {
    localStorage.setItem(localStorageKey(uid), '1')
    localStorage.setItem(localVersionKey(uid), String(WORKPLACE_TUTORIAL_VERSION))
  } catch {
    /* ignore quota / private mode */
  }
}

export function requestWorkplaceTutorialForceReplay(uid: string): void {
  try {
    sessionStorage.setItem(forceReplayKey(uid), '1')
  } catch {
    /* ignore */
  }
}

/** One-shot: true only for the next dashboard mount after Settings → Replay. */
export function consumeWorkplaceTutorialForceReplay(uid: string): boolean {
  try {
    const key = forceReplayKey(uid)
    if (sessionStorage.getItem(key) !== '1') return false
    sessionStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

/** True when this account already finished or skipped the welcome tutorial (any content version). */
export function hasWorkplaceTutorialBeenCompleted(
  uid: string,
  completedAt: string | null | undefined,
): boolean {
  if (completedAt) return true
  return isWorkplaceTutorialSeenLocally(uid)
}

export async function markWorkplaceTutorialCompleted(uid: string): Promise<void> {
  markWorkplaceTutorialSeenLocally(uid)
  await updateDoc(doc(db, 'users', uid), {
    // Store ISO string so mapUserProfile can read it reliably (not a Firestore Timestamp).
    workplaceTutorialCompletedAt: new Date().toISOString(),
    workplaceTutorialVersion: WORKPLACE_TUTORIAL_VERSION,
  })
}

/**
 * Settings-only: show the tutorial once on the next dashboard visit.
 * Does not clear completion — so it will not keep auto-opening afterward.
 */
export async function replayWorkplaceTutorial(uid: string): Promise<void> {
  requestWorkplaceTutorialForceReplay(uid)
}
