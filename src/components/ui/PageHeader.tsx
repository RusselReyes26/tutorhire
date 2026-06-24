import type { ReactNode } from 'react'
import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'

interface PageHeaderProps {
  title: string
  description?: string
  backTo?: string
  backLabel?: string
  actions?: ReactNode
  variant?: UiVariant
}

export function PageHeader({
  title,
  description,
  backTo,
  backLabel = 'Back to dashboard',
  actions,
  variant = 'default',
}: PageHeaderProps) {
  const prefix = shellPrefix(variant)

  if (prefix) {
    return (
      <div className={`${prefix}-page-header`}>
        {backTo && (
          <Link to={backTo} className={`${prefix}-page-back`}>
            <Icon icon="ph:arrow-left" width={14} />
            {backLabel}
          </Link>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h1 className={`${prefix}-page-title`}>{title}</h1>
            {description && <p className={`${prefix}-page-desc`}>{description}</p>}
          </div>
          {actions}
        </div>
      </div>
    )
  }

  return (
    <div className="mb-8">
      {backTo && (
        <Link
          to={backTo}
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          <span aria-hidden="true">←</span>
          {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-slate-600">{description}</p>}
        </div>
        {actions}
      </div>
    </div>
  )
}
