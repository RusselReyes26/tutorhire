import { Icon } from '@iconify/react'
import { formatEducationalAttainment } from '@/constants/tutorProfile'
import type { TutorProfile } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'

interface TutorQualificationsSummaryProps {
  tutor: TutorProfile
  variant?: UiVariant
}

export function TutorQualificationsSummary({
  tutor,
  variant = 'default',
}: TutorQualificationsSummaryProps) {
  const hasContent =
    tutor.professionalTitle ||
    tutor.educationalAttainment ||
    tutor.school ||
    tutor.degreeProgram ||
    tutor.yearsOfExperience > 0 ||
    tutor.certificationTags.length > 0

  if (!hasContent) return null

  const elevated = isElevatedVariant(variant)
  const prefix = elevated ? shellPrefix(variant) : null
  const wrapper = prefix
    ? `glass-card ${prefix}-detail-section`
    : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'
  const titleClass = prefix
    ? `${prefix}-detail-section-title`
    : 'text-lg font-semibold text-slate-900'
  const pillClass = prefix
    ? `${prefix}-subject-pill`
    : 'rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700'

  const rowStyle = elevated
    ? { fontSize: 13, color: 'var(--text-tertiary)', display: 'flex', gap: 8, alignItems: 'flex-start' }
    : { fontSize: 14, color: '#475569', display: 'flex', gap: 8 }

  return (
    <section className={wrapper}>
      <h3 className={titleClass}>Qualifications</h3>
      <ul style={{ marginTop: elevated ? 12 : 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {tutor.professionalTitle && (
          <li style={rowStyle}>
            <Icon icon="ph:identification-badge" width={16} style={{ flexShrink: 0, marginTop: 2, color: '#06b6d4' }} />
            <span>{tutor.professionalTitle}</span>
          </li>
        )}
        {tutor.educationalAttainment && (
          <li style={rowStyle}>
            <Icon icon="ph:graduation-cap" width={16} style={{ flexShrink: 0, marginTop: 2, color: '#8b5cf6' }} />
            <span>{formatEducationalAttainment(tutor.educationalAttainment)}</span>
          </li>
        )}
        {(tutor.school || tutor.degreeProgram) && (
          <li style={rowStyle}>
            <Icon icon="ph:buildings" width={16} style={{ flexShrink: 0, marginTop: 2, color: '#10b981' }} />
            <span>
              {[tutor.school, tutor.degreeProgram].filter(Boolean).join(' · ')}
            </span>
          </li>
        )}
        {tutor.yearsOfExperience > 0 && (
          <li style={rowStyle}>
            <Icon icon="ph:briefcase" width={16} style={{ flexShrink: 0, marginTop: 2, color: '#f59e0b' }} />
            <span>
              {tutor.yearsOfExperience} year{tutor.yearsOfExperience === 1 ? '' : 's'} experience
            </span>
          </li>
        )}
        {tutor.certificationTags.length > 0 && (
          <li>
            <div style={{ ...rowStyle, marginBottom: 8 }}>
              <Icon icon="ph:seal-check" width={16} style={{ flexShrink: 0, marginTop: 2, color: '#06b6d4' }} />
              <span>Certifications</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingLeft: elevated ? 24 : 24 }}>
              {tutor.certificationTags.map((tag) => (
                <span key={tag} className={pillClass}>
                  {tag}
                </span>
              ))}
            </div>
          </li>
        )}
      </ul>
    </section>
  )
}
