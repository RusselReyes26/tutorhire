import {
  MS_PER_DAY,
  NO_SHOW_SUSPENSION_DAYS,
  TUTOR_NO_SHOW_UNVERIFY_AFTER_OFFENSES,
} from '@/constants/noShowSuspension'

export type NoShowSuspensionTarget = 'tutor' | 'student'

export function isSuspendedUntil(suspendedUntilMs: number | null | undefined, now = Date.now()): boolean {
  if (!suspendedUntilMs) return false
  return now < suspendedUntilMs
}

export function suspensionDaysForOffense(offenseNumber: number): number {
  const index = Math.min(Math.max(offenseNumber, 1), NO_SHOW_SUSPENSION_DAYS.length) - 1
  return NO_SHOW_SUSPENSION_DAYS[index]
}

export function shouldUnverifyTutorAfterNoShowSuspension(offenseNumber: number): boolean {
  return offenseNumber >= TUTOR_NO_SHOW_UNVERIFY_AFTER_OFFENSES
}

export function formatSuspensionEndsAt(untilMs: number): string {
  return new Date(untilMs).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatSuspensionRemaining(untilMs: number, now = Date.now()): string {
  const ms = untilMs - now
  if (ms <= 0) return 'ending soon'
  const days = Math.floor(ms / MS_PER_DAY)
  const hours = Math.floor((ms % MS_PER_DAY) / (60 * 60 * 1000))
  if (days >= 1) return `${days} day${days === 1 ? '' : 's'} ${hours}h remaining`
  if (hours >= 1) return `${hours} hour${hours === 1 ? '' : 's'} remaining`
  const minutes = Math.max(1, Math.floor(ms / (60 * 1000)))
  return `${minutes} min remaining`
}

export function describeNoShowSuspensionForOffense(
  offenseNumber: number,
  target: NoShowSuspensionTarget,
): string {
  const days = suspensionDaysForOffense(offenseNumber)
  if (target === 'tutor') {
    const unverify = shouldUnverifyTutorAfterNoShowSuspension(offenseNumber)
    return unverify
      ? `${days}-day suspension and tutor verification removed (offense #${offenseNumber})`
      : `${days}-day suspension (offense #${offenseNumber})`
  }
  if (offenseNumber >= NO_SHOW_SUSPENSION_DAYS.length) {
    return `${days}-day booking ban (offense #${offenseNumber}) — repeated no-shows may lead to removal`
  }
  return `${days}-day booking ban (offense #${offenseNumber})`
}
