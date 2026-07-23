import { Icon } from '@iconify/react'
import { useState, type ReactNode } from 'react'
import { SubmitSupportTicketModal } from '@/components/reports/SubmitSupportTicketModal'
import { SettingRow } from '@/components/settings/SettingParts'
import type { UserRole } from '@/types'

const ROLE_DESCRIPTIONS: Record<Exclude<UserRole, 'admin'>, string> = {
  student:
    'Accounts can only be deleted by a TutorHire admin. Submit an account deletion request here or from Help Center → Submit Ticket.',
  parent:
    'Accounts can only be deleted by a TutorHire admin. Linked student accounts are not removed. Submit a deletion request here or from Help Center.',
  tutor:
    'Accounts can only be deleted by a TutorHire admin. Submit a deletion request here or from Help Center. Track requests under My reports in Settings.',
}

interface RequestAccountDeletionSectionProps {
  role: Exclude<UserRole, 'admin'>
  layout?: 'settings' | 'inline'
  className?: string
  children?: ReactNode
  onSubmitted?: () => void
}

export function RequestAccountDeletionSection({
  role,
  layout = 'settings',
  className,
  children,
  onSubmitted,
}: RequestAccountDeletionSectionProps) {
  const [open, setOpen] = useState(false)

  const requestButton = (
    <button
      type="button"
      className={className ?? 'btn-ghost'}
      style={
        layout === 'settings'
          ? { padding: '6px 14px', fontSize: 11, whiteSpace: 'nowrap' }
          : undefined
      }
      onClick={() => setOpen(true)}
    >
      {children ?? (
        <>
          <Icon icon="ph:user-minus" width={14} />
          Request deletion
        </>
      )}
    </button>
  )

  if (layout === 'inline') {
    return (
      <>
        {requestButton}
        <SubmitSupportTicketModal
          open={open}
          onClose={() => setOpen(false)}
          initialCategory="account_deletion"
          onSubmitted={onSubmitted}
        />
      </>
    )
  }

  return (
    <>
      <SettingRow
        icon="ph:user-minus"
        iconColor="#f59e0b"
        title="Request Account Deletion"
        description={ROLE_DESCRIPTIONS[role]}
      >
        {requestButton}
      </SettingRow>
      <SubmitSupportTicketModal
        open={open}
        onClose={() => setOpen(false)}
        initialCategory="account_deletion"
        onSubmitted={onSubmitted}
      />
    </>
  )
}
