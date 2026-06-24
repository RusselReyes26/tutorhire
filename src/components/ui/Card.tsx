import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink } from './Button'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'

interface CardProps {
  children: ReactNode
  className?: string
  hover?: boolean
}

export function Card({ children, className = '', hover }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)] ${hover ? 'transition hover:border-brand-200 hover:shadow-[var(--shadow-card-hover)]' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

interface DashboardActionCardProps {
  title: string
  description: string
  to: string
  actionLabel: string
  variant?: 'primary' | 'outline'
  icon?: ReactNode
  disabled?: boolean
  disabledLabel?: string
}

export function DashboardActionCard({
  title,
  description,
  to,
  actionLabel,
  variant = 'outline',
  icon,
  disabled,
  disabledLabel,
}: DashboardActionCardProps) {
  return (
    <Card className={disabled ? 'opacity-75' : ''}>
      {icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          {icon}
        </div>
      )}
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
      {disabled ? (
        <p className="mt-4 text-sm text-slate-400">{disabledLabel ?? 'Unavailable'}</p>
      ) : (
        <ButtonLink
          to={to}
          variant={variant === 'primary' ? 'primary' : 'outline'}
          size="sm"
          className="mt-5"
        >
          {actionLabel}
        </ButtonLink>
      )}
    </Card>
  )
}

interface StatCardProps {
  label: string
  value: string | number
  highlight?: boolean
}

export function StatCard({ label, value, highlight }: StatCardProps) {
  return (
    <Card className={highlight ? 'border-amber-200 bg-amber-50/50' : ''}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
    </Card>
  )
}

interface EmptyStateProps {
  title: string
  description?: string
  actionLabel?: string
  actionTo?: string
  variant?: UiVariant
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  variant = 'default',
}: EmptyStateProps) {
  const prefix = shellPrefix(variant)

  if (prefix) {
    return (
      <div className={`${prefix}-empty-state`}>
        <p className={`${prefix}-empty-state-title`}>{title}</p>
        {description && <p className={`${prefix}-empty-state-desc`}>{description}</p>}
        {actionLabel && actionTo && (
          <Link to={actionTo} className={`${prefix}-link`} style={{ display: 'inline-block', marginTop: 16 }}>
            {actionLabel}
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p className="font-medium text-slate-800">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{description}</p>}
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  )
}
