import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { VerificationDocumentItem } from '@/utils/verificationUi'
import { formatVerificationDateTime } from '@/utils/verificationUi'

export function VerificationBreadcrumb({ activeLabel }: { activeLabel: string }) {
  return (
    <div className="tutor-verification-breadcrumb">
      <Link to="/tutor">Dashboard</Link>
      <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
      <span className="tutor-verification-breadcrumb-active">{activeLabel}</span>
    </div>
  )
}

export function VerificationSection({
  title,
  icon,
  iconColor,
  badge,
  action,
  children,
}: {
  title: string
  icon: string
  iconColor: string
  badge?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="tutor-verification-section">
      <div className="tutor-verification-section-header">
        <span className="tutor-verification-section-title">
          <Icon icon={icon} style={{ color: iconColor, fontSize: 16 }} />
          {title}
          {badge}
        </span>
        {action}
      </div>
      <div className="tutor-verification-section-body">{children}</div>
    </div>
  )
}

const BENEFITS = [
  { icon: 'ph:seal-check-fill', color: 'var(--verified-text)', bg: 'rgba(5,150,105,0.1)', title: 'Verification Badge', desc: 'Displayed on your profile and search results' },
  { icon: 'ph:magnifying-glass-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)', title: 'Priority in Search', desc: 'Appear higher when students search for tutors' },
  { icon: 'ph:calendar-check-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', title: 'Direct Bookings', desc: 'Students can book sessions without approval' },
  { icon: 'ph:video-camera-fill', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', title: 'Video Sessions', desc: 'Access to built-in video call for sessions' },
  { icon: 'ph:chart-line-up-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.1)', title: 'Analytics Dashboard', desc: 'Track sessions, ratings, and student growth' },
  { icon: 'ph:handshake-fill', color: '#10b981', bg: 'rgba(16,185,129,0.1)', title: 'Trust Signal', desc: 'Build confidence with parents and students' },
] as const

export function VerificationBenefits({ unlocked }: { unlocked: boolean }) {
  return (
    <VerificationSection
      title="Verification Benefits"
      icon="ph:star-fill"
      iconColor="#f59e0b"
      badge={
        unlocked ? (
          <span
            style={{
              fontSize: 10,
              color: 'var(--verified-text)',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 4,
              background: 'var(--verified-bg)',
              border: '1px solid var(--verified-border)',
              marginLeft: 4,
            }}
          >
            All Unlocked
          </span>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 500, marginLeft: 4 }}>
            Unlock when verified
          </span>
        )
      }
    >
      <div className="tutor-verification-benefits-grid">
        {BENEFITS.map((benefit) => (
          <div
            key={benefit.title}
            className={`tutor-verification-benefit${unlocked ? ' unlocked' : ' locked'}`}
          >
            <div className="tutor-verification-benefit-icon" style={{ background: benefit.bg }}>
              <Icon icon={benefit.icon} style={{ color: benefit.color, fontSize: 16 }} />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{benefit.title}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>{benefit.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </VerificationSection>
  )
}

export function VerificationDocuments({
  documents,
  onOpen,
  statusLabel,
  statusClass,
  addAction,
}: {
  documents: VerificationDocumentItem[]
  onOpen: (url: string, title: string) => void
  statusLabel: string
  statusClass: 'verified' | 'pending'
  addAction?: ReactNode
}) {
  return (
    <VerificationSection
      title="Submitted Credentials"
      icon="ph:files-fill"
      iconColor="#06b6d4"
      badge={
        <span style={{ fontSize: 11, color: statusClass === 'verified' ? 'var(--verified-text)' : 'var(--pending-text)', fontWeight: 500, marginLeft: 4 }}>
          {statusLabel}
        </span>
      }
      action={addAction}
    >
      {documents.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No documents uploaded yet.</p>
      ) : (
        <div className="tutor-verification-docs-grid">
          {documents.map((doc) => (
            <button
              key={doc.key}
              type="button"
              className="tutor-verification-doc-card"
              onClick={() => onOpen(doc.url, doc.title)}
            >
              <div className="tutor-verification-doc-icon" style={{ background: doc.iconBg }}>
                <Icon icon={doc.icon} style={{ color: doc.iconColor, fontSize: 18 }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {doc.title}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>{doc.subtitle}</div>
                <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 1 }}>
                  Uploaded {formatVerificationDateTime(doc.uploadedAt)}
                </div>
              </div>
              <span className={`tutor-verification-doc-status ${doc.verified ? 'verified' : 'pending'}`}>
                <Icon icon={doc.verified ? 'ph:seal-check-fill' : 'ph:clock'} style={{ fontSize: 9 }} />
                {doc.verified ? 'Verified' : 'Pending'}
              </span>
            </button>
          ))}
        </div>
      )}
    </VerificationSection>
  )
}

export interface TimelineStep {
  title: string
  description: string
  at?: string | null
  state: 'completed' | 'current' | 'pending'
  icon?: string
}

export function VerificationTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <VerificationSection title="Verification Timeline" icon="ph:clock-clockwise-fill" iconColor="#06b6d4">
      <div>
        {steps.map((step, index) => (
          <div key={step.title} className="tutor-verification-timeline-item">
            {index < steps.length - 1 && <div className="tutor-verification-timeline-line" />}
            <div className={`tutor-verification-timeline-dot ${step.state}`}>
              <Icon
                icon={
                  step.icon ??
                  (step.state === 'completed' ? 'ph:check-bold' : step.state === 'current' ? 'ph:hourglass' : 'ph:circle')
                }
              />
            </div>
            <div style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: step.state === 'completed' && index === steps.length - 1 ? 700 : 600,
                  color: step.state === 'completed' && index === steps.length - 1 ? 'var(--verified-text)' : 'var(--text-primary)',
                }}
              >
                {step.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>{step.description}</div>
              {step.at && (
                <div
                  style={{
                    fontSize: 10,
                    color: step.state === 'completed' && index === steps.length - 1 ? 'var(--verified-text)' : 'var(--text-ghost)',
                    marginTop: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: step.state === 'completed' && index === steps.length - 1 ? 500 : 400,
                  }}
                >
                  <Icon icon="ph:clock" style={{ fontSize: 10 }} />
                  {formatVerificationDateTime(step.at)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </VerificationSection>
  )
}

export function VerificationHelpCard({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="tutor-verification-help-card" onClick={onClick}>
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 11,
          background: 'var(--info-bg)',
          border: '1px solid var(--info-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon icon="ph:question-fill" style={{ color: 'var(--info-text)', fontSize: 18 }} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Need help with verification?</div>
        <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
          Submit a support ticket to our admin team
        </div>
      </div>
      <Icon icon="ph:arrow-right" style={{ color: 'var(--text-ghost)', fontSize: 16, flexShrink: 0 }} />
    </button>
  )
}
