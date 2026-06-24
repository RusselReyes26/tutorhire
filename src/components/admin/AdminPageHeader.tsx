import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
  badge?: string
  title: string
  subtitle?: string
  actions?: ReactNode
  fadeClass?: string
}

export function AdminPageHeader({
  badge,
  title,
  subtitle,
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
          <h1 className="admin-page-title">{title}</h1>
          {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="admin-page-actions">{actions}</div>}
      </div>
    </div>
  )
}
