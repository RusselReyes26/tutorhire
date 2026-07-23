import { MS_PER_DAY } from '@/constants/noShowSuspension'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import {
  describeNoShowSuspensionForOffense,
  formatSuspensionEndsAt,
  formatSuspensionRemaining,
  isSuspendedUntil,
  suspensionDaysForOffense,
} from '@/utils/noShowSuspension'

const SUSPENSION_REASON_LABELS: Record<string, string> = {
  no_show_report: 'No-show report',
  admin_manual: 'Admin suspension',
  report_policy: 'Report resolution',
}

export interface AdminSuspensionDetails {
  userName: string
  role: AppUser['role']
  target: 'student' | 'tutor' | 'parent'
  cause: string
  offenseNumber: number
  durationDays: number
  startedAt: string
  endsAtMs: number
  endsAtLabel: string
  remainingLabel: string
  summary: string
  appliedByUid: string | null
  adminNote: string | null
}

function mapSuspensionReason(reason: string | null | undefined): string {
  if (!reason) return 'Policy violation'
  return SUSPENSION_REASON_LABELS[reason] ?? reason.replace(/_/g, ' ')
}

function buildFromSource(input: {
  userName: string
  role: AppUser['role']
  target: 'student' | 'tutor' | 'parent'
  suspendedUntilMs: number
  noShowSuspensionCount: number
  lastSuspensionAt?: string | null
  lastSuspensionReason?: string | null
  lastSuspensionBy?: string | null
  lastSuspensionNote?: string | null
}): AdminSuspensionDetails {
  const offenseNumber = Math.max(1, input.noShowSuspensionCount)
  const startedAt =
    input.lastSuspensionAt ??
    new Date(input.suspendedUntilMs - suspensionDaysForOffense(offenseNumber) * MS_PER_DAY).toISOString()
  const startedAtMs = new Date(startedAt).getTime()
  const actualDurationDays = Math.max(
    1,
    Math.round((input.suspendedUntilMs - startedAtMs) / MS_PER_DAY),
  )
  const durationDays =
    input.lastSuspensionReason === 'admin_manual'
      ? actualDurationDays
      : suspensionDaysForOffense(offenseNumber)
  const summary =
    input.lastSuspensionReason === 'admin_manual'
      ? input.target === 'tutor'
        ? `${actualDurationDays}-day admin suspension (offense #${offenseNumber})`
        : input.target === 'parent'
          ? `${actualDurationDays}-day parent restriction (offense #${offenseNumber})`
          : `${actualDurationDays}-day booking ban (offense #${offenseNumber})`
      : describeNoShowSuspensionForOffense(offenseNumber, input.target === 'parent' ? 'student' : input.target)

  return {
    userName: input.userName,
    role: input.role,
    target: input.target,
    cause: mapSuspensionReason(input.lastSuspensionReason),
    offenseNumber,
    durationDays,
    startedAt,
    endsAtMs: input.suspendedUntilMs,
    endsAtLabel: formatSuspensionEndsAt(input.suspendedUntilMs),
    remainingLabel: formatSuspensionRemaining(input.suspendedUntilMs),
    summary,
    appliedByUid: input.lastSuspensionBy ?? null,
    adminNote: input.lastSuspensionNote?.trim() || null,
  }
}

export function getAdminSuspensionDetails(
  user: AppUser,
  tutor?: TutorProfile,
): AdminSuspensionDetails | null {
  const tutorSuspended =
    user.role === 'tutor' && tutor?.suspendedUntilMs && isSuspendedUntil(tutor.suspendedUntilMs)
  const userSuspended = user.suspendedUntilMs && isSuspendedUntil(user.suspendedUntilMs)

  if (tutorSuspended && tutor?.suspendedUntilMs) {
    return buildFromSource({
      userName: user.displayName,
      role: user.role,
      target: 'tutor',
      suspendedUntilMs: tutor.suspendedUntilMs,
      noShowSuspensionCount: tutor.noShowSuspensionCount,
      lastSuspensionAt: tutor.lastSuspensionAt,
      lastSuspensionReason: tutor.lastSuspensionReason,
      lastSuspensionBy: tutor.lastSuspensionBy,
      lastSuspensionNote: tutor.lastSuspensionNote,
    })
  }

  if (userSuspended && user.suspendedUntilMs) {
    return buildFromSource({
      userName: user.displayName,
      role: user.role,
      target: user.role === 'parent' ? 'parent' : 'student',
      suspendedUntilMs: user.suspendedUntilMs,
      noShowSuspensionCount: user.noShowSuspensionCount ?? 0,
      lastSuspensionAt: user.lastSuspensionAt,
      lastSuspensionReason: user.lastSuspensionReason,
      lastSuspensionBy: user.lastSuspensionBy,
      lastSuspensionNote: user.lastSuspensionNote,
    })
  }

  return null
}

export function formatAdminSuspensionDate(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
