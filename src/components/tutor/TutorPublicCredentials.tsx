import { Icon } from '@iconify/react'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'
import type { TutorCredential } from '@/types/tutorCredential'

interface TutorPublicCredentialsProps {
  /** Approved public credentials — only type labels are shown, never files. */
  credentials?: TutorCredential[]
  verified: boolean
  variant?: UiVariant
}

/** Categories students may see — labels only, no files or personal document data. */
const VERIFIED_CHECKLIST = [
  { icon: 'ph:identification-card', label: 'Identity documents verified' },
  { icon: 'ph:graduation-cap', label: 'Academic credentials verified' },
  { icon: 'ph:seal-check', label: 'Admin review completed' },
] as const

/**
 * Public-facing verification summary only.
 * Never shows ID images, diplomas, payment proof, school details, or download links.
 */
export function TutorPublicCredentials({
  credentials = [],
  verified,
  variant = 'default',
}: TutorPublicCredentialsProps) {
  if (!verified) return null

  const elevated = isElevatedVariant(variant)
  const prefix = elevated ? shellPrefix(variant) : null
  const wrapper = prefix
    ? `glass-card ${prefix}-detail-section`
    : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'
  const sectionTitle = prefix
    ? `${prefix}-detail-section-title`
    : 'text-lg font-semibold text-slate-900'

  const extraTitles = credentials
    .map((c) => c.title.trim())
    .filter(Boolean)
    .filter((title, index, all) => all.findIndex((t) => t.toLowerCase() === title.toLowerCase()) === index)

  return (
    <section className={wrapper}>
      <h3 className={sectionTitle}>Admin verification</h3>
      <p
        style={{
          margin: elevated ? '8px 0 0' : '8px 0 0',
          fontSize: 12,
          lineHeight: 1.5,
          color: elevated ? 'var(--text-muted)' : '#64748b',
        }}
      >
        TutorHire confirmed these checks. Personal documents and payment proof stay private.
      </p>

      <ul
        style={{
          marginTop: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          listStyle: 'none',
          padding: 0,
        }}
      >
        {VERIFIED_CHECKLIST.map((item) => (
          <li
            key={item.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 13,
              color: elevated ? 'var(--text-secondary)' : '#334155',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 28,
                height: 28,
                borderRadius: 8,
                flexShrink: 0,
                background: 'rgba(16, 185, 129, 0.1)',
                color: '#059669',
              }}
              aria-hidden
            >
              <Icon icon={item.icon} width={15} />
            </span>
            <span style={{ flex: 1 }}>{item.label}</span>
            <Icon icon="ph:check-circle-fill" width={16} style={{ color: '#10b981', flexShrink: 0 }} />
          </li>
        ))}
      </ul>

      {extraTitles.length > 0 && (
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle, #e2e8f0)' }}>
          <p
            style={{
              margin: '0 0 8px',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: elevated ? 'var(--text-faint)' : '#94a3b8',
            }}
          >
            Also verified
          </p>
          <ul
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              listStyle: 'none',
              padding: 0,
              margin: 0,
            }}
          >
            {extraTitles.map((title) => (
              <li
                key={title}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 13,
                  color: elevated ? 'var(--text-tertiary)' : '#475569',
                }}
              >
                <Icon icon="ph:check" width={14} style={{ color: '#10b981', flexShrink: 0 }} />
                {title}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
