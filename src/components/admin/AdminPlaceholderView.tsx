import { Icon } from '@iconify/react'
import { useAdminShell } from '@/context/AdminShellContext'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'

interface AdminPlaceholderViewProps {
  title: string
  subtitle: string
  icon: string
  description: string
}

export function AdminPlaceholderView({
  title,
  subtitle,
  icon,
  description,
}: AdminPlaceholderViewProps) {
  const { showToast } = useAdminShell()

  return (
    <>
      <AdminPageHeader badge="Admin Control Panel" title={title} subtitle={subtitle} />
      <div className="section-card admin-fade-in admin-fd2">
        <div className="admin-placeholder-panel">
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: 'var(--info-bg)',
              border: '1px solid var(--info-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
            }}
          >
            <Icon icon={icon} style={{ fontSize: 24, color: 'var(--info-text)' }} />
          </div>
          <p style={{ marginTop: 16, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
            Coming soon
          </p>
          <p>{description}</p>
          <button
            type="button"
            className="btn-ghost"
            style={{ marginTop: 20 }}
            onClick={() => showToast(`${title} is not available yet`, 'ph:clock')}
          >
            <Icon icon="ph:bell-ringing" style={{ fontSize: 14 }} />
            Notify me when ready
          </button>
        </div>
      </div>
    </>
  )
}
