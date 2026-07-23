import { Link } from 'react-router-dom'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import type { AppUser } from '@/types'
import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'
import { isParentSuspended } from '@/utils/accountDiscipline'
import { formatSuspensionEndsAt, formatSuspensionRemaining } from '@/utils/noShowSuspension'

interface ParentSuspendedBannerProps {
  user: AppUser | null
  variant?: UiVariant
}

export function ParentSuspendedBanner({ user, variant = 'default' }: ParentSuspendedBannerProps) {
  if (!user || !isParentSuspended(user) || !user.suspendedUntilMs) return null

  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)
  const endsAt = formatSuspensionEndsAt(user.suspendedUntilMs)
  const remaining = formatSuspensionRemaining(user.suspendedUntilMs)
  const message = `You cannot book sessions for linked children during this restriction. ${remaining} (until ${endsAt}).`

  if (elevated) {
    return (
      <div className={shell.alertWarning} style={{ marginBottom: 24 }}>
        <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Parent account temporarily restricted</p>
        <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-tertiary)' }}>{message}</p>
        <p style={{ marginTop: 8, fontSize: 12 }}>
          <Link to={ACCOUNT_SUSPENSION_POLICY_PATH}>View suspension policy</Link>
        </p>
        <SuspensionBanRefundEffectNote variant="compact" className="suspension-banner-note" />
      </div>
    )
  }

  return (
    <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <p className="font-semibold text-amber-950">Parent account temporarily restricted</p>
      <p className="mt-1 text-sm text-amber-900">{message}</p>
      <p className="mt-2 text-xs text-amber-800">
        <Link to={ACCOUNT_SUSPENSION_POLICY_PATH} className="underline">
          Suspension policy
        </Link>
      </p>
      <SuspensionBanRefundEffectNote variant="compact" className="suspension-banner-note" />
    </div>
  )
}
