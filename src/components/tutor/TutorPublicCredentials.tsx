import { Icon } from '@iconify/react'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'
import type { TutorCredential } from '@/types/tutorCredential'
import { isCredentialImage } from '@/utils/tutorCredentials'
import { getSubmissionDownloadUrl } from '@/services/storage'

interface TutorPublicCredentialsProps {
  credentials: TutorCredential[]
  variant?: UiVariant
}

export function TutorPublicCredentials({ credentials, variant = 'default' }: TutorPublicCredentialsProps) {
  if (credentials.length === 0) return null

  const elevated = isElevatedVariant(variant)
  const prefix = elevated ? shellPrefix(variant) : null
  const wrapper = prefix
    ? `glass-card ${prefix}-detail-section`
    : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'
  const sectionTitle = prefix
    ? `${prefix}-detail-section-title`
    : 'text-lg font-semibold text-slate-900'
  const linkClass = prefix ? `${prefix}-link` : 'mt-2 inline-block text-sm font-medium text-brand-600 hover:underline'

  return (
    <section className={wrapper}>
      <h3 className={sectionTitle}>Credentials & certificates</h3>
      <div
        className={elevated ? '' : 'mt-4'}
        style={elevated ? { marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 } : undefined}
      >
        {credentials.map((credential) => (
          <div
            key={credential.id}
            className={elevated ? '' : 'flex gap-4 rounded-xl border border-slate-100 p-4'}
            style={
              elevated
                ? {
                    display: 'flex',
                    gap: 16,
                    padding: '16px 18px',
                    borderRadius: 12,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-elevated)',
                  }
                : undefined
            }
          >
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg"
              style={
                elevated
                  ? { border: '1px solid var(--border-subtle)', background: 'var(--bg-input)' }
                  : { background: '#f8fafc' }
              }
            >
              {isCredentialImage(credential.mimeType) ? (
                <img
                  src={credential.fileUrl}
                  alt={credential.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Icon icon="ph:file-pdf" width={28} style={{ color: '#f43f5e' }} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p style={{ fontWeight: 600, color: elevated ? 'var(--text-primary)' : undefined }}>
                {credential.title}
              </p>
              <p className="text-sm" style={{ color: elevated ? 'var(--text-muted)' : '#64748b' }}>
                {credential.issuingBody}
                {credential.yearIssued ? ` · ${credential.yearIssued}` : ''}
              </p>
              <a
                href={getSubmissionDownloadUrl(
                  credential.fileUrl,
                  credential.fileName,
                  credential.mimeType,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
                style={elevated ? { display: 'inline-block', marginTop: 8, fontSize: 12 } : { marginTop: 8 }}
              >
                View certificate →
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
