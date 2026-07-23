import { Icon } from '@iconify/react'
import '@/styles/help-support.css'

export interface HelpCategoryChip {
  id: string
  title: string
  description: string
  icon: string
  iconColor: string
  iconBg: string
  searchTerms: string
}

interface HelpCategoryBarProps {
  categories: readonly HelpCategoryChip[]
  onSelect: (searchTerm: string) => void
}

/** Compact horizontal category chips for all workplace Help pages. */
export function HelpCategoryBar({ categories, onSelect }: HelpCategoryBarProps) {
  return (
    <section className="help-cat-section" data-help-cat-bar="chips">
      <h2 className="help-cat-section__title">
        <Icon icon="ph:squares-four" width={14} style={{ color: '#06b6d4' }} />
        Browse by Category
      </h2>
      <div className="help-cat-bar" role="list">
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className="help-cat-chip"
            role="listitem"
            title={category.description}
            aria-label={category.title}
            onClick={() => onSelect(category.searchTerms.split(/\s+/)[0] ?? category.id)}
          >
            <span className="help-cat-chip-icon" style={{ background: category.iconBg }} aria-hidden>
              <Icon icon={category.icon} width={14} style={{ color: category.iconColor }} />
            </span>
            <span className="help-cat-chip-label">{category.title}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
