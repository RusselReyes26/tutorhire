export type UiVariant = 'default' | 'student' | 'tutor' | 'parent' | 'admin'

export function isElevatedVariant(variant: UiVariant): boolean {
  return variant === 'student' || variant === 'tutor' || variant === 'parent' || variant === 'admin'
}

export function shellPrefix(variant: UiVariant): 'student' | 'tutor' | 'parent' | 'admin' | null {
  if (variant === 'student') return 'student'
  if (variant === 'tutor') return 'tutor'
  if (variant === 'parent') return 'parent'
  if (variant === 'admin') return 'admin'
  return null
}

export function shellClasses(variant: UiVariant) {
  const prefix = shellPrefix(variant)
  if (!prefix) {
    return {
      label: 'mb-1 block text-sm font-medium text-slate-700',
      input: 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm',
      select: 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm',
      textarea: 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm',
      alertError: 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700',
      alertWarning: 'rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900',
      alertSuccess: 'text-sm text-green-600',
      link: 'text-sm font-medium text-brand-600 hover:underline',
      linkMuted: 'text-sm text-slate-500 hover:underline',
      loadingText: 'text-sm text-slate-500',
      panel: 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm',
      checkboxLabel: 'flex items-center gap-2 text-sm text-slate-700',
    }
  }

  return {
    label: `${prefix}-field-label`,
    input: `${prefix}-field-input`,
    select: `${prefix}-field-select`,
    textarea: `${prefix}-field-textarea`,
    alertError: `${prefix}-alert-error`,
    alertWarning: `${prefix}-alert-warning`,
    alertSuccess: `${prefix}-alert-success`,
    link: `${prefix}-link`,
    linkMuted: `${prefix}-link-muted`,
    loadingText: `${prefix}-loading-text`,
    panel: `glass-card ${prefix}-detail-section`,
    checkboxLabel: `${prefix}-checkbox-label`,
  }
}
