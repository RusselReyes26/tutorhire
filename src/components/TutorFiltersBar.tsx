import { Icon } from '@iconify/react'
import { SUBJECTS, TUTORING_MODES } from '@/constants/tutors'
import type { TutorFilters } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant } from '@/types/ui'
import {
  FIND_TUTORS_RATE_MAX,
  FIND_TUTORS_RATE_MIN,
  FIND_TUTORS_RATE_STEP,
} from '@/utils/findTutors'

interface TutorFiltersBarProps {
  filters: TutorFilters
  onChange: (filters: TutorFilters) => void
  variant?: UiVariant
}

function formatRateLabel(value: number): string {
  return value >= FIND_TUTORS_RATE_MAX ? `₱${FIND_TUTORS_RATE_MAX}+` : `₱${value.toLocaleString()}`
}

export function TutorFiltersBar({ filters, onChange, variant = 'default' }: TutorFiltersBarProps) {
  const sliderValue = filters.maxRate ?? FIND_TUTORS_RATE_MAX

  if (isElevatedVariant(variant)) {
    return (
      <div className="glass-card find-tutors-filters">
        <div className="find-tutors-filter-grid">
          <div>
            <label htmlFor="find-tutor-search" className="find-tutors-field-label">
              Search
            </label>
            <div className="find-tutors-input-wrap">
              <Icon icon="ph:magnifying-glass" width={15} className="find-tutors-input-icon" />
              <input
                id="find-tutor-search"
                type="text"
                placeholder="Name, subject, or keyword..."
                value={filters.search}
                onChange={(e) => onChange({ ...filters, search: e.target.value })}
                className="find-tutors-input with-icon"
              />
            </div>
          </div>

          <div>
            <label htmlFor="find-tutor-subject" className="find-tutors-field-label">
              Subject
            </label>
            <select
              id="find-tutor-subject"
              value={filters.subject}
              onChange={(e) => onChange({ ...filters, subject: e.target.value })}
              className="find-tutors-select"
            >
              <option value="">All Subjects</option>
              {SUBJECTS.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="find-tutor-mode" className="find-tutors-field-label">
              Mode
            </label>
            <select
              id="find-tutor-mode"
              value={filters.mode}
              onChange={(e) =>
                onChange({ ...filters, mode: e.target.value as TutorFilters['mode'] })
              }
              className="find-tutors-select"
            >
              <option value="all">Any Mode</option>
              {TUTORING_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="find-tutors-field-label-row">
              <label htmlFor="find-tutor-rate" className="find-tutors-field-label" style={{ marginBottom: 0 }}>
                Max Rate
              </label>
              <span className="find-tutors-rate-value">{formatRateLabel(sliderValue)}</span>
            </div>
            <input
              id="find-tutor-rate"
              type="range"
              className="find-tutors-range"
              min={FIND_TUTORS_RATE_MIN}
              max={FIND_TUTORS_RATE_MAX}
              step={FIND_TUTORS_RATE_STEP}
              value={sliderValue}
              onChange={(e) => {
                const value = Number(e.target.value)
                onChange({
                  ...filters,
                  maxRate: value >= FIND_TUTORS_RATE_MAX ? null : value,
                })
              }}
            />
            <div className="find-tutors-range-labels">
              <span>₱{FIND_TUTORS_RATE_MIN}</span>
              <span>₱{FIND_TUTORS_RATE_MAX}+</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search" className="mb-1 block text-sm font-medium text-slate-700">
            Search
          </label>
          <input
            id="search"
            type="text"
            placeholder="Name or keyword..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <div>
          <label htmlFor="subject" className="mb-1 block text-sm font-medium text-slate-700">
            Subject
          </label>
          <select
            id="subject"
            value={filters.subject}
            onChange={(e) => onChange({ ...filters, subject: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="">All subjects</option>
            {SUBJECTS.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mode" className="mb-1 block text-sm font-medium text-slate-700">
            Tutoring mode
          </label>
          <select
            id="mode"
            value={filters.mode}
            onChange={(e) =>
              onChange({ ...filters, mode: e.target.value as TutorFilters['mode'] })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="all">All modes</option>
            {TUTORING_MODES.map((mode) => (
              <option key={mode.value} value={mode.value}>
                {mode.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="maxRate" className="mb-1 block text-sm font-medium text-slate-700">
            Max rate (₱/hr)
          </label>
          <input
            id="maxRate"
            type="number"
            min={0}
            placeholder="Any"
            value={filters.maxRate ?? ''}
            onChange={(e) =>
              onChange({
                ...filters,
                maxRate: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => onChange({ ...filters, verifiedOnly: e.target.checked })}
          className="rounded border-slate-300"
        />
        Show verified tutors only (bookable)
      </label>
    </div>
  )
}
