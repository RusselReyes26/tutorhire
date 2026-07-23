import { Icon } from '@iconify/react'
import { RequestAccountDeletionSection } from '@/components/settings/RequestAccountDeletionSection'
import { SettingRow, SettingsSection } from '@/components/settings/SettingParts'
import type { UserRole } from '@/types'

interface AccountSettingsSectionProps {
  email: string
  onResetPassword: () => void
  resettingPassword?: boolean
  role: Exclude<UserRole, 'admin'>
  onTicketSubmitted?: () => void
}

export function AccountSettingsSection({
  email,
  onResetPassword,
  resettingPassword = false,
  role,
  onTicketSubmitted,
}: AccountSettingsSectionProps) {
  return (
    <SettingsSection title="Account" icon="ph:user-circle-gear" iconColor="#06b6d4">
      <SettingRow
        icon="ph:lock-simple"
        iconColor="#f59e0b"
        title="Change Password"
        description="We'll email you a reset link"
      >
        <button
          type="button"
          className="btn-ghost"
          style={{ padding: '6px 14px', fontSize: 11 }}
          onClick={onResetPassword}
          disabled={resettingPassword}
        >
          <Icon icon="ph:arrow-right" width={13} />
          {resettingPassword ? 'Sending…' : 'Change'}
        </button>
      </SettingRow>
      <SettingRow
        icon="ph:envelope-simple"
        iconColor="#06b6d4"
        title="Email Address"
        description={email}
      >
        <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Managed at sign-up</span>
      </SettingRow>
      <RequestAccountDeletionSection role={role} onSubmitted={onTicketSubmitted} />
    </SettingsSection>
  )
}
