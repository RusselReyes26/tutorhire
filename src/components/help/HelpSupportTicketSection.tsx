import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SubmitSupportTicketModal } from '@/components/reports/SubmitSupportTicketModal'
import { useAuth } from '@/context/AuthContext'
import type { SupportTicketCategory } from '@/constants/supportTickets'
import type { UserRole } from '@/types'
import { settingsPathForRole } from '@/utils/reportUi'
import '@/styles/help-support.css'

function appointmentsPathForRole(role: UserRole): string {
  if (role === 'parent') return '/parent/appointments'
  if (role === 'tutor') return '/tutor/appointments'
  return '/student/appointments'
}

interface HelpSupportTicketSectionProps {
  variant?: 'banner' | 'sidebar'
  initialCategory?: SupportTicketCategory
  autoOpen?: boolean
  onAutoOpenHandled?: () => void
  onSubmitted?: () => void
  title?: string
  description?: string
}

export function HelpSupportTicketSection({
  variant = 'sidebar',
  initialCategory,
  autoOpen,
  onAutoOpenHandled,
  onSubmitted,
  title = 'Submit a support ticket',
  description = 'For account deletion, payment questions, technical issues, or other platform concerns — not for reporting another user.',
}: HelpSupportTicketSectionProps) {
  const { profile } = useAuth()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (autoOpen) {
      setOpen(true)
      onAutoOpenHandled?.()
    }
  }, [autoOpen, onAutoOpenHandled])

  const settingsPath = profile ? settingsPathForRole(profile.role) : '/student/settings'
  const appointmentsPath = profile ? appointmentsPathForRole(profile.role) : '/student/appointments'

  const modal = (
    <SubmitSupportTicketModal
      open={open}
      onClose={() => setOpen(false)}
      initialCategory={initialCategory}
      onSubmitted={onSubmitted}
    />
  )

  if (variant === 'banner') {
    return (
      <>
        <div className="glass-card help-support-banner">
          <div className="help-support-banner-info">
            <span className="help-support-banner-icon">
              <Icon icon="ph:flag-fill" style={{ color: '#f43f5e', fontSize: 22 }} />
            </span>
            <div className="help-support-banner-text">
              <div className="help-support-banner-title">{title}</div>
              <div className="help-support-banner-desc">{description}</div>
            </div>
          </div>
          <div className="help-support-banner-actions">
            <button type="button" className="btn-primary" style={{ fontSize: 12, padding: '9px 16px' }} onClick={() => setOpen(true)}>
              <Icon icon="ph:ticket-fill" width={14} />
              Submit support ticket
            </button>
            <Link to={settingsPath} className="btn-ghost" style={{ fontSize: 12, padding: '9px 14px', textDecoration: 'none' }}>
              My Reports
            </Link>
          </div>
        </div>
        {modal}
      </>
    )
  }

  return (
    <>
      <div className="glass-card help-support-card">
        <div className="help-support-header">
          <Icon icon="ph:flag-fill" style={{ color: '#f43f5e', fontSize: 16 }} />
          {title}
        </div>
        <p className="help-support-description">{description}</p>

        <div className="help-support-actions">
          <button
            type="button"
            className="help-support-action help-support-action--primary"
            onClick={() => setOpen(true)}
          >
            <span className="help-support-action-icon" style={{ background: 'rgba(244,63,94,0.12)' }}>
              <Icon icon="ph:ticket-fill" style={{ color: '#f43f5e', fontSize: 18 }} />
            </span>
            <span className="help-support-action-body">
              <span className="help-support-action-title">Submit support ticket</span>
              <span className="help-support-action-desc">
                Account deletion, payments, platform issues, and more
              </span>
            </span>
            <Icon icon="ph:arrow-right" className="help-support-action-arrow" />
          </button>

          <Link to={settingsPath} className="help-support-action">
            <span className="help-support-action-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
              <Icon icon="ph:shield-warning" style={{ color: 'var(--success-text, #059669)', fontSize: 18 }} />
            </span>
            <span className="help-support-action-body">
              <span className="help-support-action-title">My Reports</span>
              <span className="help-support-action-desc">Track submitted tickets in Settings</span>
            </span>
            <Icon icon="ph:arrow-right" className="help-support-action-arrow" />
          </Link>
        </div>

        <p className="help-support-footnote">
          To report a tutor, student, or session problem, open{' '}
          <Link to={appointmentsPath}>Appointments</Link> and use <strong>Report</strong> on the booking — not a
          support ticket.
        </p>
      </div>
      {modal}
    </>
  )
}
