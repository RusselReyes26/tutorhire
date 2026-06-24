import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'

interface LoadingSpinnerProps {
  label?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: UiVariant
}

const SIZE_CLASSES = {
  sm: 'h-5 w-5 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-[3px]',
}

export function LoadingSpinner({ label, size = 'md', variant = 'default' }: LoadingSpinnerProps) {
  const prefix = shellPrefix(variant)
  const spinnerClass = prefix
    ? `${prefix}-spinner animate-spin rounded-full ${SIZE_CLASSES[size]}`
    : `animate-spin rounded-full border-brand-200 border-t-brand-600 ${SIZE_CLASSES[size]}`

  const labelClass = prefix ? `${prefix}-loading-text` : 'text-sm text-slate-500'

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div className={spinnerClass} role="status" aria-label={label ?? 'Loading'} />
      {label && <p className={labelClass}>{label}</p>}
    </div>
  )
}
