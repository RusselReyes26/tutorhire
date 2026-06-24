import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'

interface TutorRatingDisplayProps {
  averageRating: number
  ratingCount: number
  size?: 'sm' | 'md'
  variant?: UiVariant
}

export function TutorRatingDisplay({
  averageRating,
  ratingCount,
  size = 'sm',
  variant = 'default',
}: TutorRatingDisplayProps) {
  if (ratingCount === 0) {
    const prefix = shellPrefix(variant)
    if (prefix) {
      return <p className={`${prefix}-rating-empty`}>No ratings yet</p>
    }
    return (
      <p className={`text-slate-400 ${size === 'sm' ? 'text-xs' : 'text-sm'}`}>No ratings yet</p>
    )
  }

  if (isElevatedVariant(variant)) {
    const prefix = shellPrefix(variant)!
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: size === 'sm' ? 12 : 13 }}>
        <StarRow rating={averageRating} variant={variant} />
        <span className={`${prefix}-rating-text`}>{averageRating.toFixed(1)}</span>
        <span className={`${prefix}-rating-count`}>({ratingCount})</span>
      </div>
    )
  }

  const textSize = size === 'sm' ? 'text-xs' : 'text-sm'

  return (
    <div className={`flex items-center gap-1.5 ${textSize} text-amber-600`}>
      <StarRow rating={averageRating} />
      <span className="font-medium text-slate-700">{averageRating.toFixed(1)}</span>
      <span className="text-slate-400">({ratingCount})</span>
    </div>
  )
}

function StarRow({ rating, variant = 'default' }: { rating: number; variant?: UiVariant }) {
  const stars = []
  for (let i = 1; i <= 5; i++) {
    const filled = i <= Math.round(rating)
    stars.push(
      <span
        key={i}
        style={
          isElevatedVariant(variant ?? 'default')
            ? { color: filled ? '#f59e0b' : 'var(--text-ghost)' }
            : undefined
        }
        className={!isElevatedVariant(variant ?? 'default') ? (filled ? 'text-amber-500' : 'text-slate-300') : undefined}
      >
        ★
      </span>,
    )
  }
  return <span aria-hidden="true">{stars}</span>
}
