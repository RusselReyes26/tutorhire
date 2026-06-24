import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { TutorProfilePageChrome } from '@/components/tutor/TutorProfilePageChrome'
import { TutorPublicProfileView } from '@/components/tutor/TutorPublicProfileView'
import type { TutorProfile } from '@/types/tutor'
import { getApprovedCredentials } from '@/utils/tutorCredentials'
import { isTutorVerified } from '@/utils/verification'

interface TutorProfilePreviewViewProps {
  tutor: TutorProfile
  completedSessionCount: number
}

export function TutorProfilePreviewView({
  tutor,
  completedSessionCount,
}: TutorProfilePreviewViewProps) {
  const approvedCredentials = getApprovedCredentials(tutor.credentials ?? [])

  return (
    <div className="tutor-profile-page">
      <TutorProfilePageChrome
        title="Student & Parent Preview"
        subtitle="This is how students and parents see your live public profile."
        breadcrumbs={[
          { label: 'Dashboard', to: '/tutor' },
          { label: 'My Profile', to: '/tutor/profile' },
          { label: 'Preview', active: true },
        ]}
        actions={
          <>
            <Link to="/tutor/profile?mode=edit" className="btn-primary">
              <Icon icon="ph:pencil-simple" width={14} />
              Edit Profile
            </Link>
            <Link to="/tutor/profile" className="btn-secondary">
              <Icon icon="ph:arrow-left" width={14} />
              Back to Profile
            </Link>
          </>
        }
      />

      <div className="tutor-prof-preview-banner">
        <Icon icon="ph:eye" width={20} style={{ color: '#06b6d4', flexShrink: 0 }} />
        <p>
          <strong style={{ color: 'var(--text-secondary)' }}>Preview mode</strong>
          <span style={{ color: 'var(--text-muted)' }}>
            {' '}
            — Booking and messaging actions are disabled here. Students see the same layout with
            those features enabled.
          </span>
        </p>
      </div>

      <TutorPublicProfileView
        tutor={tutor}
        variant="tutor"
        completedSessionCount={completedSessionCount}
        canViewCredentials={isTutorVerified(tutor)}
        approvedCredentials={approvedCredentials}
        viewerActionsDisabled
      />
    </div>
  )
}
