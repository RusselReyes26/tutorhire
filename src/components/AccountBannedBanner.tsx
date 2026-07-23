import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import type { AppUser } from '@/types'
import { isAccountPermanentlyBanned } from '@/utils/accountDiscipline'
import { Link } from 'react-router-dom'
import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'

interface AccountBannedBannerProps {
  user: AppUser | null
  variant?: UiVariant
}

export function AccountBannedBanner({ user, variant = 'default' }: AccountBannedBannerProps) {
  if (!user || !isAccountPermanentlyBanned(user)) return null

  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)
  const message =
    user.banReason?.trim() ||
    'Your account has been permanently restricted from using TutorHire booking and messaging features.'

  const body = (
    <>
      <p style={{ fontWeight: 600 }}>Account permanently banned</p>
      <p style={{ marginTop: 6, fontSize: 13 }}>{message}</p>
      <p style={{ marginTop: 8, fontSize: 12 }}>
        Read our{' '}
        <Link to={ACCOUNT_SUSPENSION_POLICY_PATH} className="underline">
          suspension &amp; ban policy
        </Link>{' '}
        or contact Support from Help if you believe this was a mistake.
      </p>
    </>
  )

  if (elevated) {
    return (
      <div className={shell.alertError} style={{ marginBottom: 24 }}>
        {body}
      </div>
    )
  }

  return (
    <div className="mb-6 rounded-2xl border border-rose-400 bg-rose-50 p-5 text-rose-900">
      {body}
    </div>
  )
}
