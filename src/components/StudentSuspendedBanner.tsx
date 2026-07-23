import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import type { AppUser } from '@/types'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'
import {
  formatSuspensionEndsAt,
  formatSuspensionRemaining,
  isStudentSuspended,
} from '@/utils/studentSuspension'

interface StudentSuspendedBannerProps {
  user: AppUser | null
  variant?: UiVariant
}

export function StudentSuspendedBanner({ user, variant = 'default' }: StudentSuspendedBannerProps) {
  if (!user || !isStudentSuspended(user) || !user.suspendedUntilMs) return null

  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)
  const endsAt = formatSuspensionEndsAt(user.suspendedUntilMs)
  const remaining = formatSuspensionRemaining(user.suspendedUntilMs)

  const message = `You cannot book new tutoring sessions because of a no-show report. ${remaining} (until ${endsAt}). You can still view appointments and assignments.`

  if (elevated) {
    return (
      <div className={shell.alertWarning} style={{ marginBottom: 24 }}>
        <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Booking temporarily suspended</p>
        <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-tertiary)' }}>{message}</p>
        <SuspensionBanRefundEffectNote variant="compact" className="suspension-banner-note" />
      </div>
    )
  }

  return (
    <div className="mb-6 rounded-2xl border border-rose-300 bg-rose-50 p-5">
      <p className="font-semibold text-rose-900">Booking temporarily suspended</p>
      <p className="mt-1 text-sm text-rose-800">{message}</p>
      <SuspensionBanRefundEffectNote variant="compact" className="suspension-banner-note" />
    </div>
  )
}
