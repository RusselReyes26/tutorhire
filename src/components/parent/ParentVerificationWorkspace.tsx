import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { type ReactNode, useState } from 'react'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { ParentVerificationApplyForm } from '@/components/parent/ParentVerificationApplyForm'
import {
  VerificationSection,
  VerificationTimeline,
  type TimelineStep,
} from '@/components/tutor/verification/TutorVerificationShared'
import type { ParentVerificationApplication } from '@/types/parentVerification'
import type { AppUser } from '@/types'
import { canSubmitParentVerification } from '@/utils/parentVerification'
import '@/styles/tutor-verification.css'
import '@/styles/parent-verification.css'

interface ParentVerificationWorkspaceProps {
  profile: AppUser
  application: ParentVerificationApplication | null
  onRefresh: () => void
}

export function ParentVerificationWorkspace({
  profile,
  application,
  onRefresh,
}: ParentVerificationWorkspaceProps) {
  const status = profile.parentVerificationStatus ?? 'not_started'
  const submitCheck = canSubmitParentVerification(status, application)
  const [termsOpen, setTermsOpen] = useState(false)

  const termsButton = (
    <button type="button" className="btn-primary parent-ver-terms-btn" onClick={() => setTermsOpen(true)}>
      <Icon icon="ph:file-text-fill" style={{ fontSize: 15 }} />
      Read Parent Verification Terms
    </button>
  )

  const termsInlineLink = (
    <button
      type="button"
      className="parent-link"
      style={{
        fontWeight: 600,
        textDecoration: 'underline',
        background: 'none',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        font: 'inherit',
      }}
      onClick={() => setTermsOpen(true)}
    >
      Parent Verification Terms
    </button>
  )

  let body: ReactNode

  if (status === 'approved') {
    body = (
      <div>
        <ParentHero
          variant="verified"
          badge="Verified parent"
          badgeIcon="ph:shield-check-fill"
          title="Your parent account is verified"
          description="You can link student accounts and book sessions for children aged 6–14 once they confirm your link request."
          sealIcon="ph:shield-check-fill"
          actions={
            <Link to="/parent/children" className="btn-primary">
              <Icon icon="ph:users-three" style={{ fontSize: 14 }} />
              Manage children
            </Link>
          }
        />
        <div className="tutor-verification-grid">
          <div className="glass-card" style={{ padding: '20px 22px' }}>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
              Keep your linked children’s addresses and profiles up to date so home sessions can be booked
              smoothly. You can reopen the {termsInlineLink} anytime.
            </p>
          </div>
          <ParentHelpCard />
        </div>
      </div>
    )
  } else if (status === 'pending_review') {
    const timeline: TimelineStep[] = [
      {
        title: 'Application submitted',
        description: 'Your ID documents were received.',
        at: application?.submittedAt ?? null,
        state: 'completed',
      },
      {
        title: 'Admin review',
        description: 'Usually 1–2 business days. You will be notified when a decision is made.',
        state: 'current',
      },
      {
        title: 'Verified & ready to book',
        description: 'After approval, link children and book tutors for eligible students.',
        state: 'pending',
      },
    ]

    body = (
      <div>
        <ParentHero
          variant="pending"
          badge="Under review"
          badgeIcon="ph:hourglass-medium-fill"
          title="Verification under review"
          description="Our team is reviewing your government ID. This usually takes 1–2 business days. Booking for children aged 6–14 unlocks after approval."
          sealIcon="ph:hourglass-medium-fill"
        />
        <div className="tutor-verification-grid">
          <VerificationTimeline steps={timeline} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <VerificationSection title="While you wait" icon="ph:lightbulb-fill" iconColor="#f59e0b">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                <li>Prepare your children’s TutorHire emails for linking.</li>
                <li>Review booking &amp; payment terms before your first session.</li>
                <li>You can still browse tutors; booking for young children waits on approval.</li>
              </ul>
            </VerificationSection>
            <ParentHelpCard />
          </div>
        </div>
      </div>
    )
  } else if (status === 'rejected') {
    body = (
      <div>
        <ParentHero
          variant="rejected"
          badge="Application declined"
          badgeIcon="ph:x-circle-fill"
          title="Your verification was not approved"
          description={
            application?.rejectionReason ??
            'Please review the feedback and submit a corrected application with a clear government ID.'
          }
          sealIcon="ph:x-circle-fill"
          actions={termsButton}
        />
        <div className="tutor-verification-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {submitCheck.ok ? (
              <ParentVerificationApplyForm
                profile={profile}
                latestApp={application}
                onSubmitted={onRefresh}
              />
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{submitCheck.reason}</p>
            )}
          </div>
          <ParentHelpCard />
        </div>
      </div>
    )
  } else {
    body = (
      <div>
        <ParentHero
          variant="apply"
          badge="Get verified"
          badgeIcon="ph:shield-check-fill"
          title="Verify your parent account"
          description="Upload a government ID so we can confirm you are a parent or legal guardian. Verified parents can book tutors for linked students aged 6–14 after the student confirms the link."
          sealIcon="ph:identification-card-fill"
          actions={termsButton}
        />
        <div className="tutor-verification-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {!submitCheck.ok ? (
              <div className="tutor-verification-form-section">
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{submitCheck.reason}</p>
              </div>
            ) : (
              <ParentVerificationApplyForm
                profile={profile}
                latestApp={application}
                onSubmitted={onRefresh}
              />
            )}
          </div>
          <ParentHelpCard />
        </div>
      </div>
    )
  }

  return (
    <>
      {body}
      <LegalPolicyModal
        kind={termsOpen ? 'parent-verification' : null}
        onClose={() => setTermsOpen(false)}
      />
    </>
  )
}

function ParentHero({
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
          {actions ? <div className="tutor-verification-actions">{actions}</div> : null}
        </div>
      </div>
    </div>
  )
}

function ParentHelpCard() {
  return (
    <aside className="parent-ver-aside">
      <div className="parent-ver-aside-card">
        <h3>How verification works</h3>
        <ol className="parent-ver-checklist">
          <li>
            <Icon icon="ph:identification-card" width={16} style={{ color: '#0891b2', flexShrink: 0 }} />
            Submit a clear government ID (front &amp; back)
          </li>
          <li>
            <Icon icon="ph:hourglass-medium" width={16} style={{ color: '#0891b2', flexShrink: 0 }} />
            Wait for admin review (usually 1–2 business days)
          </li>
          <li>
            <Icon icon="ph:link-simple" width={16} style={{ color: '#0891b2', flexShrink: 0 }} />
            Link your children, then book tutors for ages 6–14
          </li>
        </ol>
      </div>
      <Link to="/parent/help" className="tutor-verification-help-card parent-ver-help-link">
        <Icon icon="ph:lifebuoy-fill" style={{ fontSize: 22, color: '#06b6d4' }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Need help?</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Linking children, bookings, and verification FAQs.
          </div>
        </div>
        <Icon icon="ph:arrow-right" style={{ marginLeft: 'auto', color: 'var(--text-faint)' }} />
      </Link>
    </aside>
  )
}
