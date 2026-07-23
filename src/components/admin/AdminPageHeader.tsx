import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'
import { AdminInfoPopoverButton } from '@/components/admin/AdminInfoPopoverButton'

interface AdminPageHeaderProps {
  badge?: string
  title: string
  subtitle?: string
  titleInfo?: { title: string; description: string }
  actions?: ReactNode
  fadeClass?: string
}

export function AdminPageHeader({
  badge,
  title,
  subtitle,
  titleInfo,
  actions,
  fadeClass = 'admin-fade-in admin-fd1',
}: AdminPageHeaderProps) {
  return (
    <div className={fadeClass} style={{ marginBottom: 28 }}>
      <div className="admin-page-header">
        <div>
          {badge && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="admin-badge">
                <Icon icon="ph:shield-star-fill" style={{ fontSize: 10 }} />
                {badge}
              </span>
            </div>
          )}
          <h1 className="admin-page-title admin-page-title--with-info">
            <span>{title}</span>
            {titleInfo ? (
              <AdminInfoPopoverButton
                title={titleInfo.title}
                description={titleInfo.description}
                align="left"
              />
            ) : null}
          </h1>
          {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="admin-page-actions">{actions}</div>}
      </div>
    </div>
  )
}
