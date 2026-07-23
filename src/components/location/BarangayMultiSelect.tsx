import { Icon } from '@iconify/react'
import { POPULAR_BARANGAYS, ROSARIO_BARANGAYS } from '@/constants/rosarioLocation'

interface BarangayMultiSelectProps {
  selected: string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  label?: string
}

export function BarangayMultiSelect({
  selected,
  onChange,
  disabled = false,
  label = 'Areas you offer home sessions in Rosario',
}: BarangayMultiSelectProps) {
  function toggle(barangay: string) {
    if (disabled) return
    onChange(
      selected.includes(barangay)
        ? selected.filter((b) => b !== barangay)
        : [...selected, barangay],
    )
  }

  function selectPopular() {
    if (disabled) return
    const merged = new Set([...selected, ...POPULAR_BARANGAYS])
    onChange([...merged])
  }

  function selectAll() {
    if (disabled) return
    onChange([...ROSARIO_BARANGAYS])
  }

  function clearAll() {
    if (disabled) return
    onChange([])
  }

  return (
    <div className="tutor-prof-service-areas">
      <div className="tutor-prof-service-areas-header">
        <label className="tutor-field-label" style={{ marginBottom: 0 }}>
          {label}
        </label>
        <span className="tutor-prof-service-areas-count">
          {selected.length} selected
        </span>
      </div>

      <div className="tutor-prof-service-areas-actions">
        <button
          type="button"
          className="tutor-prof-service-areas-chip"
          onClick={selectPopular}
          disabled={disabled}
        >
          <Icon icon="ph:star-fill" width={12} />
          Popular areas
        </button>
        <button
          type="button"
          className="tutor-prof-service-areas-chip"
          onClick={selectAll}
          disabled={disabled}
        >
          All Rosario
        </button>
        <button
          type="button"
          className="tutor-prof-service-areas-chip"
          onClick={clearAll}
          disabled={disabled}
        >
          Clear
        </button>
      </div>

      <div className="tutor-prof-service-areas-grid">
        {ROSARIO_BARANGAYS.map((barangay) => {
          const active = selected.includes(barangay)
          const popular = (POPULAR_BARANGAYS as readonly string[]).includes(barangay)
          return (
            <button
              key={barangay}
              type="button"
              disabled={disabled}
              onClick={() => toggle(barangay)}
              className={`tutor-prof-service-area-item${active ? ' selected' : ''}`}
            >
              <Icon
                icon={active ? 'ph:check-square-fill' : 'ph:square'}
                width={14}
                className="tutor-prof-service-area-check"
              />
              <span>{barangay}</span>
              {popular ? (
                <Icon icon="ph:star-fill" width={11} className="tutor-prof-service-area-star" />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
