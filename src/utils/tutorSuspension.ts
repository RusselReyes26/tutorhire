import type { TutorProfile } from '@/types/tutor'
import { isSuspendedUntil } from '@/utils/noShowSuspension'

export function isTutorSuspended(tutor: TutorProfile, now = Date.now()): boolean {
  return isSuspendedUntil(tutor.suspendedUntilMs, now)
}

// Re-export shared helpers used by tutor UI and admin.
export {
  describeNoShowSuspensionForOffense,
  formatSuspensionEndsAt,
  formatSuspensionRemaining,
  suspensionDaysForOffense,
  shouldUnverifyTutorAfterNoShowSuspension as shouldUnverifyAfterNoShowSuspension,
} from '@/utils/noShowSuspension'
