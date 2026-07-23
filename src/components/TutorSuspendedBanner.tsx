import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import type { TutorProfile } from '@/types/tutor'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'
import { formatSuspensionEndsAt, formatSuspensionRemaining, isTutorSuspended } from '@/utils/tutorSuspension'

interface TutorSuspendedBannerProps {
  tutor: TutorProfile | null
  variant?: UiVariant
}

export function TutorSuspendedBanner({ tutor, variant = 'default' }: TutorSuspendedBannerProps) {
  if (!tutor || !isTutorSuspended(tutor) || !tutor.suspendedUntilMs) return null

  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)
  const endsAt = formatSuspensionEndsAt(tutor.suspendedUntilMs)
  const remaining = formatSuspensionRemaining(tutor.suspendedUntilMs)

  const message = `Your profile is hidden from Find Tutors because of a no-show report. ${remaining} (until ${endsAt}). You can still manage existing appointments.`

  if (elevated) {
    return (
      <div className={shell.alertWarning} style={{ marginBottom: 24 }}>
        <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Account temporarily suspended</p>
        <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-tertiary)' }}>{message}</p>
        <SuspensionBanRefundEffectNote variant="compact" className="suspension-banner-note" />
      </div>
    )
  }

  return (
    <div className="mb-6 rounded-2xl border border-rose-300 bg-rose-50 p-5">
      <p className="font-semibold text-rose-900">Account temporarily suspended</p>
      <p className="mt-1 text-sm text-rose-800">{message}</p>
      <SuspensionBanRefundEffectNote variant="compact" className="suspension-banner-note" />
    </div>
  )
}
