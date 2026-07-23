import { type ReactNode, useState } from 'react'
import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { ImageLightbox } from '@/components/media/ImageLightbox'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { TutorCredentialUploadModal } from '@/components/tutor/TutorCredentialUploadModal'
import { TutorVerificationApplyForm } from '@/components/tutor/verification/TutorVerificationApplyForm'
import { VerificationHelpSection } from '@/components/tutor/verification/VerificationHelpSection'
import {
  VerificationBenefits,
  VerificationBreadcrumb,
  VerificationDocuments,
  VerificationTimeline,
  type TimelineStep,
} from '@/components/tutor/verification/TutorVerificationShared'
import { useTutorShell } from '@/context/TutorShellContext'
import type { TutorVerificationStats } from '@/services/verificationStats'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfile } from '@/types/tutor'
import type { VerificationApplication } from '@/types/verification'
import { canSubmitVerification } from '@/utils/verification'
import {
  buildVerificationDocuments,
  copyPublicProfileUrl,
  formatCredentialId,
  formatVerificationDate,
  tutorEducationLine,
  tutorSubjectsLine,
} from '@/utils/verificationUi'
import { getInitials } from '@/utils/studentUi'

interface TutorVerificationWorkspaceProps {
  tutor: TutorProfile
  application: VerificationApplication | null
  stats: TutorVerificationStats | null
  onRefresh: (tutor: TutorProfile, application: VerificationApplication | null) => void
}

export function TutorVerificationWorkspace({
  tutor,
  application,
  stats,
  onRefresh,
}: TutorVerificationWorkspaceProps) {
  const { showToast } = useTutorShell()
  const status = tutor.verificationStatus
  const submitCheck = canSubmitVerification(tutor, application)
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  function openDocument(url: string, title: string) {
    setLightbox({ src: url, alt: title })
  }

  async function handleShare() {
    try {
      await copyPublicProfileUrl(tutor.uid)
      showToast('Public profile link copied to clipboard', 'ph:check-circle-fill')
    } catch {
      showToast('Could not copy link', 'ph:warning')
    }
  }

  const lightboxOverlay = (
    <ImageLightbox
      src={lightbox?.src ?? null}
      alt={lightbox?.alt}
      open={Boolean(lightbox)}
      onClose={() => setLightbox(null)}
    />
  )

  if (status === 'approved' && tutor.verified) {
    return (
      <>
        <VerifiedView
          tutor={tutor}
          application={application}
          stats={stats}
          onOpen={openDocument}
          onShare={handleShare}
          onCredentialAdded={(credential) => {
            onRefresh(
              { ...tutor, credentials: [...(tutor.credentials ?? []), credential] },
              application,
            )
            showToast('Credential submitted for admin review', 'ph:upload-simple')
          }}
        />
        {lightboxOverlay}
      </>
    )
  }

  if (status === 'pending_review') {
    return (
      <>
        <PendingView application={application} onOpen={openDocument} />
        {lightboxOverlay}
      </>
    )
  }

  if (status === 'rejected') {
    return (
      <>
        <RejectedView
          tutor={tutor}
          application={application}
          submitCheck={submitCheck}
          onOpen={openDocument}
          onRefresh={onRefresh}
        />
        {lightboxOverlay}
      </>
    )
  }

  return (
    <>
      <ApplyView
        tutor={tutor}
        application={application}
        submitCheck={submitCheck}
        onRefresh={onRefresh}
      />
      {lightboxOverlay}
    </>
  )
}

function VerifiedView({
  tutor,
  application,
  stats,
  onOpen,
  onShare,
  onCredentialAdded,
}: {
  tutor: TutorProfile
  application: VerificationApplication | null
  stats: TutorVerificationStats | null
  onOpen: (url: string, title: string) => void
  onShare: () => void
  onCredentialAdded: (credential: TutorCredential) => void
}) {
  const [uploadOpen, setUploadOpen] = useState(false)
  const credentialId = formatCredentialId(application)
  const verifiedOn = application?.reviewedAt
  const documents = buildVerificationDocuments(application, true)
  const timeline = buildApprovedTimeline(application)
  const initials = getInitials(tutor.displayName)
  const educationLine = tutorEducationLine(tutor)
  const credentials = tutor.credentials ?? []

  return (
    <div>
      <VerificationBreadcrumb activeLabel="Tutor Verification" />

      <div className="tutor-verification-hero verified">
        <div className="tutor-verification-hero-inner">
          <div className="tutor-verification-seal verified">
            <Icon icon="ph:seal-check-fill" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="tutor-verification-badge verified">
              <Icon icon="ph:shield-check-fill" style={{ fontSize: 20 }} />
              Verified Tutor
            </div>
            <h1 className="tutor-verification-title">
              You are a <span className="tutor-verification-shimmer">verified tutor</span>
            </h1>
            <p className="tutor-verification-desc">
              Students and parents can now book sessions with you directly. Your verification badge is visible on your
              public profile, boosting trust and discoverability across the platform.
            </p>
            <div className="tutor-verification-actions">
              <Link to={`/tutors/${tutor.uid}`} className="btn-primary">
                <Icon icon="ph:eye" style={{ fontSize: 14 }} /> View Public Profile
              </Link>
              <button type="button" className="btn-secondary" onClick={onShare}>
                <Icon icon="ph:share-network" style={{ fontSize: 14 }} /> Share Verification
              </button>
            </div>
          </div>
          <div className="tutor-verification-meta hide-mobile">
            <div className="tutor-verification-meta-label">Verified on</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{formatVerificationDate(verifiedOn)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
              Credential ID: <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-tertiary)' }}>{credentialId}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="tutor-verification-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VerificationDocuments
            documents={documents}
            onOpen={onOpen}
            statusLabel="All verified"
            statusClass="verified"
            addAction={
              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: 11, padding: '5px 10px' }}
                onClick={() => setUploadOpen(true)}
              >
                <Icon icon="ph:plus" style={{ fontSize: 12 }} /> Add Document
              </button>
            }
          />
          <VerificationBenefits unlocked />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VerificationTimeline steps={timeline} />

          <div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10, paddingLeft: 2 }}>
              Shareable Credential
            </div>
            <div className="tutor-verification-credential-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 18 }}>
                <div style={{ width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg, #f43f5e, #fb923c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                  {initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{tutor.displayName}</span>
                    <Icon icon="ph:seal-check-fill" style={{ color: 'var(--verified-text)', fontSize: 15 }} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{educationLine}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 1 }}>{tutorSubjectsLine(tutor)}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 9, color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Credential ID</div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>{credentialId}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 9, color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Verified Since</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>{formatVerificationDate(verifiedOn)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '4px 10px', borderRadius: 6, background: 'var(--verified-bg)', border: '1px solid var(--verified-border)' }}>
                  <Icon icon="ph:shield-check-fill" style={{ color: 'var(--verified-text)', fontSize: 11 }} />
                  <span style={{ fontSize: 10, color: 'var(--verified-text)', fontWeight: 600 }}>Verified</span>
                </div>
              </div>
            </div>
            <button type="button" className="btn-ghost" style={{ width: '100%', justifyContent: 'center', padding: '10px 14px', marginTop: 10 }} onClick={onShare}>
              <Icon icon="ph:copy" style={{ fontSize: 13 }} /> Copy Credential Link
            </button>
          </div>

          <SinceVerificationStats stats={stats} tutor={tutor} />
          <VerificationHelpSection />
        </div>
      </div>

      <TutorCredentialUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        tutorId={tutor.uid}
        credentials={credentials}
        onSubmitted={onCredentialAdded}
      />
    </div>
  )
}

function PendingView({
  application,
  onOpen,
}: {
  application: VerificationApplication | null
  onOpen: (url: string, title: string) => void
}) {
  const documents = buildVerificationDocuments(application, false)
  const timeline = buildPendingTimeline(application)

  return (
    <div>
      <VerificationBreadcrumb activeLabel="Tutor Verification" />
      <Hero
        variant="pending"
        badge="Application Under Review"
        badgeIcon="ph:hourglass-high-fill"
        title="Your verification is being reviewed"
        description="An admin is reviewing your documents and payment proof. You stay visible in search, but bookings stay locked until you're approved."
        sealIcon="ph:hourglass-high-fill"
      />
      <div className="tutor-verification-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VerificationDocuments documents={documents} onOpen={onOpen} statusLabel="Pending review" statusClass="pending" />
          <VerificationBenefits unlocked={false} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VerificationTimeline steps={timeline} />
          <VerificationHelpSection />
        </div>
      </div>
    </div>
  )
}

function RejectedView({
  tutor,
  application,
  submitCheck,
  onRefresh,
  onOpen,
}: {
  tutor: TutorProfile
  application: VerificationApplication | null
  submitCheck: ReturnType<typeof canSubmitVerification>
  onRefresh: (tutor: TutorProfile, application: VerificationApplication | null) => void
  onOpen: (url: string, title: string) => void
}) {
  const documents = buildVerificationDocuments(application, false)
  const timeline = buildRejectedTimeline(application)

  return (
    <div>
      <VerificationBreadcrumb activeLabel="Tutor Verification" />
      <Hero
        variant="rejected"
        badge="Application Declined"
        badgeIcon="ph:x-circle-fill"
        title="Your verification was not approved"
        description={application?.rejectionReason ?? 'Please review the feedback below and submit a corrected application.'}
        sealIcon="ph:x-circle-fill"
      />
      <div className="tutor-verification-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {documents.length > 0 && (
            <VerificationDocuments documents={documents} onOpen={onOpen} statusLabel="Not approved" statusClass="pending" />
          )}
          {submitCheck.allowed ? (
            <TutorVerificationApplyForm tutor={tutor} latestApp={application} onSubmitted={onRefresh} />
          ) : (
            <div className="tutor-verification-form-section">
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{submitCheck.reason}</p>
              {submitCheck.needsProfileSetup && (
                <Link to="/tutor/profile" className="btn-primary" style={{ marginTop: 14, display: 'inline-flex' }}>
                  Complete profile
                </Link>
              )}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VerificationTimeline steps={timeline} />
          <VerificationBenefits unlocked={false} />
          <VerificationHelpSection />
        </div>
      </div>
    </div>
  )
}

function ApplyView({
  tutor,
  application,
  submitCheck,
  onRefresh,
}: {
  tutor: TutorProfile
  application: VerificationApplication | null
  submitCheck: ReturnType<typeof canSubmitVerification>
  onRefresh: (tutor: TutorProfile, application: VerificationApplication | null) => void
}) {
  const [termsOpen, setTermsOpen] = useState(false)

  return (
    <div>
      <VerificationBreadcrumb activeLabel="Tutor Verification" />
      <Hero
        variant="apply"
        badge="Get Verified"
        badgeIcon="ph:seal-check-fill"
        title="Become a verified tutor"
        description="Submit your credentials and ₱399 payment proof to unlock bookings, your verification badge, and priority placement in search. You must be 18 years or older to register as a tutor."
        sealIcon="ph:seal-check-fill"
        actions={
          <button type="button" className="btn-secondary" onClick={() => setTermsOpen(true)}>
            <Icon icon="ph:file-text" style={{ fontSize: 14 }} /> Read terms
          </button>
        }
      />
      <div className="tutor-verification-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {submitCheck.allowed ? (
            <TutorVerificationApplyForm tutor={tutor} latestApp={application} onSubmitted={onRefresh} />
          ) : (
            <div className="tutor-verification-form-section">
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
                {submitCheck.needsProfileSetup ? 'Complete your tutor profile first' : 'Cannot submit yet'}
              </p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{submitCheck.reason}</p>
              {submitCheck.needsProfileSetup && (
                <Link to="/tutor/profile" className="btn-primary" style={{ marginTop: 14, display: 'inline-flex' }}>
                  Go to My Profile
                </Link>
              )}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <VerificationBenefits unlocked={false} />
          <VerificationTimeline steps={buildApplyTimeline()} />
          <VerificationHelpSection />
        </div>
      </div>
      <LegalPolicyModal
        kind={termsOpen ? 'tutor-verification' : null}
        onClose={() => setTermsOpen(false)}
      />
    </div>
  )
}

function Hero({
  variant,
  badge,
  badgeIcon,
  title,
  description,
  sealIcon,
  actions,
}: {
  variant: 'verified' | 'pending' | 'rejected' | 'apply'
  badge: string
  badgeIcon: string
  title: string
  description: string
  sealIcon: string
  actions?: ReactNode
}) {
  return (
    <div className={`tutor-verification-hero ${variant}`}>
      <div className="tutor-verification-hero-inner">
        <div className={`tutor-verification-seal ${variant}`}>
          <Icon icon={sealIcon} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={`tutor-verification-badge ${variant}`}>
            <Icon icon={badgeIcon} style={{ fontSize: 18 }} />
            {badge}
          </div>
          <h1 className="tutor-verification-title">{title}</h1>
          <p className="tutor-verification-desc">{description}</p>
          {actions && <div className="tutor-verification-actions">{actions}</div>}
        </div>
      </div>
    </div>
  )
}

function SinceVerificationStats({
  stats,
  tutor,
}: {
  stats: TutorVerificationStats | null
  tutor: TutorProfile
}) {
  const rating = stats?.averageRating ?? tutor.averageRating
  const stars = rating > 0 ? '★'.repeat(Math.round(rating)) : '—'

  return (
    <div className="glass-card" style={{ padding: '20px 22px' }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon icon="ph:chart-pie-slice-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
        Since Verification
      </div>
      <StatRow icon="ph:users-fill" iconColor="#06b6d4" label="Students connected" value={String(stats?.studentsConnected ?? 0)} />
      <div className="tutor-verification-stats-divider" />
      <StatRow icon="ph:video-camera-fill" iconColor="#8b5cf6" label="Sessions completed" value={String(stats?.sessionsCompleted ?? 0)} />
      <div className="tutor-verification-stats-divider" />
      <StatRow
        icon="ph:star-fill"
        iconColor="#f59e0b"
        label="Average rating"
        value={
          rating > 0 ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {rating.toFixed(1)} <span style={{ color: '#f59e0b', fontSize: 11 }}>{stars}</span>
            </span>
          ) : (
            '—'
          )
        }
      />
      <div className="tutor-verification-stats-divider" />
      <StatRow icon="ph:eye-fill" iconColor="#f43f5e" label="Profile views" value={String(stats?.profileViews ?? 0)} />
    </div>
  )
}

function StatRow({
  icon,
  iconColor,
  label,
  value,
}: {
  icon: string
  iconColor: string
  label: string
  value: ReactNode
}) {
  return (
    <div className="tutor-verification-stats-row">
      <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Icon icon={icon} style={{ fontSize: 13, color: iconColor }} />
        {label}
      </span>
      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
    </div>
  )
}

function buildApplyTimeline(): TimelineStep[] {
  return [
    { title: 'Complete profile', description: 'Subjects, rate, and bio on your tutor profile', state: 'current' },
    { title: 'Submit documents', description: 'Upload ID, diploma, and payment proof', state: 'pending' },
    { title: 'Admin review', description: 'Our team verifies your credentials', state: 'pending' },
    { title: 'Go live', description: 'Receive your verification badge and accept bookings', state: 'pending', icon: 'ph:seal-check-fill' },
  ]
}

function buildPendingTimeline(application: VerificationApplication | null): TimelineStep[] {
  return [
    {
      title: 'Documents Submitted',
      description: 'Your application was received',
      at: application?.submittedAt,
      state: 'completed',
    },
    {
      title: 'Under Review',
      description: 'An admin is reviewing your credentials and payment',
      state: 'current',
    },
    {
      title: 'Verification Approved',
      description: 'You will be notified when approved',
      state: 'pending',
      icon: 'ph:seal-check-fill',
    },
  ]
}

function buildRejectedTimeline(application: VerificationApplication | null): TimelineStep[] {
  return [
    {
      title: 'Documents Submitted',
      description: 'Application received',
      at: application?.submittedAt,
      state: 'completed',
    },
    {
      title: 'Under Review',
      description: 'Admin reviewed your submission',
      at: application?.reviewedAt,
      state: 'completed',
    },
    {
      title: 'Application Declined',
      description: application?.rejectionReason ?? 'Corrections required before resubmitting',
      at: application?.reviewedAt,
      state: 'current',
      icon: 'ph:x-circle-fill',
    },
  ]
}

function buildApprovedTimeline(application: VerificationApplication | null): TimelineStep[] {
  const submitted = application?.submittedAt
  const reviewed = application?.reviewedAt
  const docCount = application
    ? [
        application.documents.diplomaUrl,
        application.documents.idFrontUrl,
        application.documents.idBackUrl,
        ...application.documents.certificateUrls,
        application.paymentScreenshotUrl,
      ].filter(Boolean).length
    : 0

  return [
    {
      title: 'Documents Submitted',
      description: `${docCount} document${docCount === 1 ? '' : 's'} uploaded successfully`,
      at: submitted,
      state: 'completed',
    },
    {
      title: 'Under Review',
      description: 'Admin reviewed all submitted credentials',
      at: reviewed ?? submitted,
      state: 'completed',
    },
    {
      title: 'Payment Confirmed',
      description: `Verification fee of ₱${application?.paymentAmount ?? 399} processed`,
      at: submitted,
      state: 'completed',
    },
    {
      title: 'Verification Approved',
      description: "All credentials validated — you're now verified",
      at: reviewed,
      state: 'completed',
      icon: 'ph:seal-check-fill',
    },
  ]
}
