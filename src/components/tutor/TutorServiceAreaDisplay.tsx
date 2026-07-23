import { Icon } from '@iconify/react'
import { useState } from 'react'
import { ROSARIO_MUNICIPALITY } from '@/constants/rosarioLocation'
import { formatServedBarangaysList, sortServedBarangays } from '@/utils/rosarioAddress'

const INLINE_LIMIT = 4

interface TutorServiceAreaDisplayProps {
  serviceBarangays: string[]
  metaClassName?: string
}

export function TutorServiceAreaDisplay({
  serviceBarangays,
  metaClassName = '',
}: TutorServiceAreaDisplayProps) {
  const [expanded, setExpanded] = useState(false)
  const served = sortServedBarangays(serviceBarangays)

  if (served.length === 0) {
    return (
      <p className={metaClassName}>
        <Icon icon="ph:map-pin" width={14} style={{ color: '#06b6d4' }} />
        {ROSARIO_MUNICIPALITY}
      </p>
    )
  }

  const showExpand = served.length > INLINE_LIMIT && !expanded
  const visible = showExpand ? served.slice(0, INLINE_LIMIT) : served
  const hiddenCount = served.length - INLINE_LIMIT

  return (
    <div className={metaClassName} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <Icon icon="ph:map-pin" width={14} style={{ color: '#06b6d4', marginTop: 2, flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 4 }}>
            Home sessions · {ROSARIO_MUNICIPALITY}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Serves: </span>
            {formatServedBarangaysList(visible)}
            {showExpand ? ` +${hiddenCount} more` : ''}
          </div>
          {showExpand && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              style={{
                marginTop: 6,
                padding: 0,
                border: 'none',
                background: 'none',
                color: '#06b6d4',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Show all {served.length} barangays
            </button>
          )}
          {expanded && served.length > INLINE_LIMIT && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              style={{
                marginTop: 6,
                padding: 0,
                border: 'none',
                background: 'none',
                color: 'var(--text-faint)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Show less
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
