import { Link } from 'react-router-dom'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import type { TutorProfile } from '@/types/tutor'
import { isTutorVerified } from '@/utils/verification'

interface UnverifiedTutorBannerProps {
  tutor: TutorProfile | null
  variant?: UiVariant
}

export function UnverifiedTutorBanner({ tutor, variant = 'default' }: UnverifiedTutorBannerProps) {
  if (tutor && isTutorVerified(tutor)) return null

  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)

  if (!tutor) {
    if (elevated) {
      return (
        <div className={shell.alertWarning} style={{ marginBottom: 24 }}>
          <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Set up your tutor profile first</p>
          <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-tertiary)' }}>
            Save your subjects, hourly rate, and bio on My Profile before you can apply for verification.
          </p>
          <Link to="/tutor/profile?mode=edit" className={shell.link} style={{ display: 'inline-block', marginTop: 12 }}>
            Go to My Profile →
          </Link>
        </div>
      )
    }

    return (
      <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <p className="font-semibold text-brand-900">Set up your tutor profile first</p>
        <p className="mt-1 text-sm text-brand-800">
          Save your subjects, hourly rate, and bio on My Profile before you can apply for verification.
        </p>
        <Link to="/tutor/profile?mode=edit" className="mt-3 inline-block text-sm font-medium text-brand-700 underline">
          Go to My Profile →
        </Link>
      </div>
    )
  }

  const message =
    tutor.verificationStatus === 'pending_review'
      ? "You applied but you're not live yet. Bookings, appointments, and assignments stay locked until an admin approves your verification."
      : tutor.verificationStatus === 'rejected'
        ? 'Your application was declined. Update your documents and re-submit to go live on TutorHire.'
        : 'Complete verification to go live — accept bookings, manage appointments, and create assignments.'

  if (elevated) {
    return (
      <div className={shell.alertWarning} style={{ marginBottom: 24 }}>
        <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
          {tutor.verificationStatus === 'pending_review' ? "You're not live yet" : 'Verification required'}
        </p>
        <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-tertiary)' }}>{message}</p>
        {tutor.verificationStatus !== 'pending_review' && (
          <Link to="/tutor/verification" className={shell.link} style={{ display: 'inline-block', marginTop: 12 }}>
            Go to Get Verified →
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <p className="font-semibold text-amber-900">
        {tutor.verificationStatus === 'pending_review' ? "You're not live yet" : 'Verification required'}
      </p>
      <p className="mt-1 text-sm text-amber-800">{message}</p>
      {tutor.verificationStatus !== 'pending_review' && (
        <Link to="/tutor/verification" className="mt-3 inline-block text-sm font-medium text-brand-700 underline">
          Go to Get Verified →
        </Link>
      )}
    </div>
  )
}
