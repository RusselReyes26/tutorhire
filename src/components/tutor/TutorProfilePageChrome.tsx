import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface BreadcrumbItem {
  label: string
  to?: string
  active?: boolean
}

interface TutorProfilePageChromeProps {
  title: string
  subtitle: string
  breadcrumbs: BreadcrumbItem[]
  actions?: ReactNode
}

export function TutorProfilePageChrome({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: TutorProfilePageChromeProps) {
  return (
    <div className="tutor-prof-fade-in tutor-prof-fd1" style={{ marginBottom: 24 }}>
      <div className="tutor-profile-breadcrumb">
        {breadcrumbs.map((item, index) => (
          <span key={`${item.label}-${index}`} style={{ display: 'contents' }}>
            {index > 0 && (
              <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
            )}
            {item.active || !item.to ? (
              <span className="tutor-profile-breadcrumb-active">{item.label}</span>
            ) : (
              <Link to={item.to} className="tutor-profile-breadcrumb-muted">
                {item.label}
              </Link>
            )}
          </span>
        ))}
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 className="tutor-profile-title">{title}</h1>
          <p className="tutor-profile-subtitle">{subtitle}</p>
        </div>
        {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
      </div>
    </div>
  )
}
