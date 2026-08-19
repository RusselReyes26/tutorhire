import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import type { AppUser } from '@/types'
import { SettingsSection } from '@/components/settings/SettingParts'
import { ABOUT_PATH, ABOUT_TITLE } from '@/constants/about'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import { PLATFORM_LEGAL_POLICY_LINKS } from '@/constants/platformPolicies'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'

interface LegalPoliciesSectionProps {
  profile: AppUser
  helpPath: string
  className?: string
}

function formatAcceptedAt(iso: string | undefined | null): string | null {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return null
  }
}

export function LegalPoliciesSection({
  profile,
  helpPath,
  className = '',
}: LegalPoliciesSectionProps) {
  const acceptedLabel = formatAcceptedAt(profile.platformTermsAcceptedAt)
  const parentBookingAckLabel =
    profile.role === 'parent' ? formatAcceptedAt(profile.parentBookingPolicyAcknowledgedAt) : null

  return (
    <SettingsSection
      title="Legal & policies"
      icon="ph:scales-fill"
      iconColor="#6366f1"
      className={className}
    >
      {acceptedLabel ? (
        <p className="settings-legal-accepted-note">
          <Icon icon="ph:check-circle-fill" width={14} aria-hidden />
          Terms accepted on {acceptedLabel}
          {profile.platformTermsVersion ? ` (version ${profile.platformTermsVersion})` : ''}.
        </p>
      ) : (
        <p className="settings-legal-accepted-note muted">
          Review the policies below. New accounts accept Terms and Privacy at registration.
        </p>
      )}

      {profile.role === 'parent' && parentBookingAckLabel ? (
        <p className="settings-legal-accepted-note">
          <Icon icon="ph:check-circle-fill" width={14} aria-hidden />
          Parent booking responsibilities acknowledged on {parentBookingAckLabel}.
        </p>
      ) : null}

      <SuspensionBanRefundEffectNote variant="compact" className="settings-legal-refund-note" />

      <div className="settings-legal-links">
        <Link to={ABOUT_PATH} className="settings-legal-link">
          <Icon icon="ph:info" width={16} />
          {ABOUT_TITLE}
        </Link>
        <Link to={TERMS_OF_SERVICE_PATH} className="settings-legal-link">
          <Icon icon="ph:file-text" width={16} />
          {TERMS_OF_SERVICE_TITLE}
        </Link>
        <Link to={PRIVACY_POLICY_PATH} className="settings-legal-link">
          <Icon icon="ph:shield-check" width={16} />
          {PRIVACY_POLICY_TITLE}
        </Link>
        {PLATFORM_LEGAL_POLICY_LINKS.map((link) => (
          <Link key={link.to} to={link.to} className="settings-legal-link">
            <Icon icon="ph:book-open-text" width={16} />
            {link.label}
          </Link>
        ))}
        <Link to={helpPath} className="settings-legal-link">
          <Icon icon="ph:question" width={16} />
          Help Center
        </Link>
      </div>
    </SettingsSection>
  )
}
