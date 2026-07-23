import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  consumeWorkplaceTutorialForceReplay,
  hasWorkplaceTutorialBeenCompleted,
  markWorkplaceTutorialCompleted,
  markWorkplaceTutorialSeenLocally,
} from '@/services/workplaceTutorial'

/**
 * Shows the workplace onboarding modal once per account on the role dashboard home.
 *
 * - First login / never completed → auto-open once
 * - After dismiss → never auto-open again (localStorage + Firestore)
 * - Settings Replay → one-shot force open via sessionStorage, then stays dismissed
 *
 * Important: /tutors and /messages remount the student/parent layout via AdaptiveDashboardRouteLayout,
 * so in-memory "dismissed" state is lost. We persist completion so returning home does not reopen it.
 */
export function useWorkplaceTutorial(canShow: boolean) {
  const { profile, refreshProfile } = useAuth()
  const [open, setOpen] = useState(false)
  const [finishedLocally, setFinishedLocally] = useState(false)
  const finishingRef = useRef(false)
  /** Survives React Strict Mode double-effects after Settings → Replay. */
  const forceReplayActiveRef = useRef(false)

  const tutorialSeen =
    finishedLocally ||
    Boolean(
      profile?.uid &&
        hasWorkplaceTutorialBeenCompleted(profile.uid, profile.workplaceTutorialCompletedAt),
    )

  const finishTutorial = useCallback(async () => {
    if (finishingRef.current) return
    finishingRef.current = true
    forceReplayActiveRef.current = false
    setFinishedLocally(true)
    setOpen(false)

    if (!profile?.uid) {
      finishingRef.current = false
      return
    }

    // Persist immediately so remounting the layout (e.g. /tutors → /student) still sees it.
    markWorkplaceTutorialSeenLocally(profile.uid)

    if (profile.workplaceTutorialCompletedAt) {
      finishingRef.current = false
      return
    }

    try {
      await markWorkplaceTutorialCompleted(profile.uid)
      await refreshProfile()
    } catch {
      // localStorage already marked — modal stays dismissed across remounts this session/device.
    } finally {
      finishingRef.current = false
    }
  }, [profile?.uid, profile?.workplaceTutorialCompletedAt, refreshProfile])

  useEffect(() => {
    if (!canShow || !profile?.uid) {
      setOpen(false)
      return
    }

    // Settings → Replay: consume session flag once, keep open for this layout lifetime.
    if (consumeWorkplaceTutorialForceReplay(profile.uid)) {
      forceReplayActiveRef.current = true
    }

    if (forceReplayActiveRef.current) {
      setFinishedLocally(false)
      setOpen(true)
      return
    }

    if (tutorialSeen) {
      setOpen(false)
      return
    }

    setOpen(true)
  }, [canShow, profile?.uid, tutorialSeen])

  return {
    open,
    tutorialSeen,
    finishTutorial,
    closeTutorial: () => setOpen(false),
  }
}
