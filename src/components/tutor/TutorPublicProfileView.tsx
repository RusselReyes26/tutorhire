import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { BookSessionForm } from '@/components/BookSessionForm'
import { TutorCompletedSessionsStat } from '@/components/tutor/TutorCompletedSessionsStat'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { TutorPublicCredentials } from '@/components/tutor/TutorPublicCredentials'
import { TutorQualificationsSummary } from '@/components/tutor/TutorQualificationsSummary'
import { TutorProfileReviewsSection } from '@/components/tutor/TutorProfileReviewsSection'
import { TutorRatingDisplay } from '@/components/TutorRatingDisplay'
import { VerificationStatusBadge } from '@/components/VerificationStatusBadge'
import { DAYS_OF_WEEK, formatTutoringMode } from '@/constants/tutors'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfile } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isTutorBookable } from '@/utils/verification'

type ProfileSurfaceVariant = Extract<UiVariant, 'student' | 'parent' | 'tutor'>

function getDetailSurface(prefix: 'student' | 'parent' | 'tutor') {
  return {
    grid: `${prefix}-detail-grid`,
    section: `glass-card ${prefix}-detail-section`,
    sectionTitle: `${prefix}-detail-section-title`,
    body: `${prefix}-detail-body`,
    meta: `${prefix}-detail-meta`,
    rate: `${prefix}-detail-rate`,
    rateLabel: `${prefix}-detail-rate-label`,
    subjectPill: `${prefix}-subject-pill`,
    link: `${prefix}-link`,
    alertWarning: `${prefix}-alert-warning`,
    alertSuccess: `${prefix}-alert-success`,
  }
}

interface TutorPublicProfileViewProps {
  tutor: TutorProfile
  variant: ProfileSurfaceVariant
  completedSessionCount: number
  canViewCredentials: boolean
  approvedCredentials: TutorCredential[]
  showViewerActions?: boolean
  viewerActionsDisabled?: boolean
  booked?: boolean
  messaging?: boolean
  canMessage?: boolean
  messageBlockedReason?: string | null
  appointmentsPath?: string
  onMessageTutor?: () => void
  onBookSuccess?: () => void
  onReportTutor?: () => void
}

export function TutorPublicProfileView({
  tutor,
  variant,
  completedSessionCount,
  canViewCredentials,
  approvedCredentials,
  showViewerActions = true,
  viewerActionsDisabled = false,
  booked = false,
  messaging = false,
  canMessage = false,
  messageBlockedReason = null,
  appointmentsPath = '/student/appointments',
  onMessageTutor,
  onBookSuccess,
  onReportTutor,
}: TutorPublicProfileViewProps) {
  const bookable = isTutorBookable(tutor)
  const showActions = showViewerActions || viewerActionsDisabled
  const prefix =
    variant === 'tutor' || variant === 'parent' || variant === 'student' ? variant : 'student'
  const surface = getDetailSurface(prefix)
  const avatarClass = prefix === 'parent' ? 'parent-rec-avatar' : 'tutor-rec-avatar'

  return (
    <div
      style={{ display: 'grid', gap: 20, gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 340px)' }}
      className={surface.grid}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className={surface.section}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div className={avatarClass} style={{ width: 56, height: 56, overflow: 'hidden' }}>
                <TutorProfileAvatar tutor={tutor} alt="" className="h-full w-full object-cover" />
              </div>
              <div>
                <h2
                  style={{
                    fontSize: 24,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: 'var(--text-primary)',
                  }}
                >
                  {tutor.displayName}
                </h2>
                {tutor.professionalTitle && (
                  <p style={{ marginTop: 2, fontSize: 13, color: 'var(--text-muted)' }}>
                    {tutor.professionalTitle}
                  </p>
                )}
                <p style={{ marginTop: 4, fontSize: 13, color: 'var(--text-muted)' }}>
                  {formatTutoringMode(tutor.mode)}
                </p>
                <div style={{ marginTop: 8 }}>
                  <TutorRatingDisplay
                    averageRating={tutor.averageRating}
                    ratingCount={tutor.ratingCount}
                    size="md"
                    variant={variant}
                  />
                  <TutorCompletedSessionsStat count={completedSessionCount} variant={variant} />
                </div>
              </div>
            </div>
            <VerificationStatusBadge
              status={tutor.verificationStatus}
              verified={tutor.verified}
              variant={variant}
            />
          </div>

          {tutor.bio ? (
            <p className={surface.body}>{tutor.bio}</p>
          ) : (
            <p className={surface.body} style={{ fontStyle: 'italic', color: 'var(--text-faint)' }}>
              No bio added yet.
            </p>
          )}

          {tutor.location && (
            <p className={surface.meta}>
              <Icon icon="ph:map-pin" width={14} style={{ color: '#06b6d4' }} />
              {tutor.location}
            </p>
          )}
        </section>

        <TutorQualificationsSummary tutor={tutor} variant={variant} />

        <TutorProfileReviewsSection tutorId={tutor.uid} variant={variant} />

        {tutor.subjects.length > 0 && (
          <section className={surface.section}>
            <h3 className={surface.sectionTitle}>Subjects</h3>
            <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {tutor.subjects.map((subject) => (
                <span key={subject} className={surface.subjectPill}>
                  {subject}
                </span>
              ))}
            </div>
          </section>
        )}

        {tutor.availability.length > 0 && (
          <section className={surface.section}>
            <h3 className={surface.sectionTitle}>Availability</h3>
            <ul style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tutor.availability.map((slot, index) => (
                <li
                  key={index}
                  style={{
                    fontSize: 13,
                    color: 'var(--text-tertiary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Icon icon="ph:clock" width={14} style={{ color: 'var(--text-faint)' }} />
                  <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>
                    {DAYS_OF_WEEK.find((d) => d.value === slot.day)?.label}
                  </span>
                  <span style={{ color: 'var(--text-ghost)' }}>·</span>
                  {slot.startTime} – {slot.endTime}
                </li>
              ))}
            </ul>
          </section>
        )}

        {canViewCredentials && (
          <TutorPublicCredentials credentials={approvedCredentials} variant={variant} />
        )}
      </div>

      <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className={surface.section}>
          <p className={surface.rateLabel}>Hourly rate</p>
          <p className={surface.rate}>₱{tutor.hourlyRate}</p>
          <p className={surface.rateLabel}>per hour</p>

          {showActions && (
            <div className={viewerActionsDisabled ? 'tutor-viewer-actions-preview' : undefined}>
              <button
                type="button"
                onClick={onMessageTutor}
                disabled={messaging || viewerActionsDisabled || !canMessage}
                className="btn-ghost"
                style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}
              >
                <Icon icon="ph:chat-circle-dots" width={16} />
                {messaging ? 'Opening chat...' : 'Message tutor'}
              </button>
              {!viewerActionsDisabled && !canMessage && messageBlockedReason && (
                <p style={{ marginTop: 8, fontSize: 11, lineHeight: 1.5, color: 'var(--text-faint)' }}>
                  {messageBlockedReason}
                </p>
              )}

              {onReportTutor && !viewerActionsDisabled && (
                <button
                  type="button"
                  onClick={onReportTutor}
                  className="btn-ghost"
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    marginTop: 8,
                    color: 'var(--text-faint)',
                    fontSize: 12,
                  }}
                >
                  <Icon icon="ph:flag" width={14} />
                  Report
                </button>
              )}

              <div
                style={{
                  marginTop: 24,
                  paddingTop: 24,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <h3
                  style={{
                    marginBottom: 16,
                    fontSize: 15,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                  }}
                >
                  Book a session
                </h3>
                {viewerActionsDisabled ? (
                  <BookSessionForm
                    tutor={tutor}
                    onSuccess={() => {}}
                    variant={variant}
                    previewDisabled
                  />
                ) : !bookable ? (
                  <div className={surface.alertWarning}>
                    <p style={{ fontWeight: 600 }}>
                      {tutor.verificationStatus === 'pending_review'
                        ? 'Applied — not live yet'
                        : 'This tutor is not live yet'}
                    </p>
                    <p style={{ marginTop: 6 }}>
                      {tutor.verificationStatus === 'pending_review'
                        ? 'Booking will open once an admin approves this tutor.'
                        : 'Only verified tutors can accept bookings on TutorHire.'}
                    </p>
                  </div>
                ) : booked ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <p className={surface.alertSuccess}>
                      Booking request sent! The tutor will confirm soon.
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      You can now message this tutor about your booking.
                    </p>
                    <Link to={appointmentsPath} className={surface.link}>
                      View my appointments →
                    </Link>
                  </div>
                ) : (
                  <BookSessionForm
                    tutor={tutor}
                    onSuccess={onBookSuccess ?? (() => {})}
                    variant={variant}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
