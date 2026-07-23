import { Icon } from '@iconify/react'
import { BookSessionForm } from '@/components/BookSessionForm'
import { BookingRequestSuccessPanel } from '@/components/booking/BookingRequestSuccessPanel'
import { TutorCompletedSessionsStat } from '@/components/tutor/TutorCompletedSessionsStat'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { TutorPublicCredentials } from '@/components/tutor/TutorPublicCredentials'
import { TutorQualificationsSummary } from '@/components/tutor/TutorQualificationsSummary'
import { TutorServiceAreaDisplay } from '@/components/tutor/TutorServiceAreaDisplay'
import { TutorProfileReviewsSection } from '@/components/tutor/TutorProfileReviewsSection'
import { TutorRatingDisplay } from '@/components/TutorRatingDisplay'
import { VerificationStatusBadge } from '@/components/VerificationStatusBadge'
import { DAYS_OF_WEEK, formatTutoringMode } from '@/constants/tutors'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfile } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isTutorBookable } from '@/utils/verification'
import { getDisplayableTutorBio } from '@/utils/tutorProfileDisplay'
import '@/styles/tutor-public-profile.css'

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
  bookedAppointmentId?: string | null
  payerId?: string
  messaging?: boolean
  canMessage?: boolean
  messageBlockedReason?: string | null
  appointmentsPath?: string
  onMessageTutor?: () => void
  onBookSuccess?: (appointmentId: string) => void
  onBookAnother?: () => void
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
  bookedAppointmentId = null,
  payerId,
  messaging = false,
  canMessage = false,
  messageBlockedReason = null,
  appointmentsPath = '/student/appointments',
  onMessageTutor,
  onBookSuccess,
  onBookAnother,
  onReportTutor,
}: TutorPublicProfileViewProps) {
  const bookable = isTutorBookable(tutor)
  const showActions = showViewerActions || viewerActionsDisabled
  const prefix =
    variant === 'tutor' || variant === 'parent' || variant === 'student' ? variant : 'student'
  const surface = getDetailSurface(prefix)
  const avatarClass = prefix === 'parent' ? 'parent-rec-avatar' : 'tutor-rec-avatar'
  const displayBio = getDisplayableTutorBio(tutor.bio)

  return (
    <div
      style={{ display: 'grid', gap: 20, gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 340px)' }}
      className={surface.grid}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className={`${surface.section} tutor-profile-hero`}>
          <div className="tutor-profile-hero__top">
            <div className={`${avatarClass} tutor-profile-hero__avatar`}>
              <TutorProfileAvatar tutor={tutor} alt="" className="h-full w-full object-cover" />
            </div>

            <div className="tutor-profile-hero__identity">
              <div className="tutor-profile-hero__title-row">
                <h2 className="tutor-profile-hero__name">{tutor.displayName}</h2>
                <VerificationStatusBadge
                  status={tutor.verificationStatus}
                  verified={tutor.verified}
                  variant={variant}
                />
              </div>

              {tutor.professionalTitle ? (
                <p className="tutor-profile-hero__title">{tutor.professionalTitle}</p>
              ) : null}

              <div className="tutor-profile-hero__meta-row">
                <span className="tutor-profile-hero__mode">
                  <Icon
                    icon={
                      tutor.mode === 'online'
                        ? 'ph:video-camera'
                        : tutor.mode === 'home'
                          ? 'ph:house'
                          : 'ph:arrows-left-right'
                    }
                    width={13}
                  />
                  {formatTutoringMode(tutor.mode)}
                </span>
                <span className="tutor-profile-hero__meta-dot" aria-hidden>
                  ·
                </span>
                <TutorRatingDisplay
                  averageRating={tutor.averageRating}
                  ratingCount={tutor.ratingCount}
                  size="md"
                  variant={variant}
                />
              </div>

              <TutorCompletedSessionsStat count={completedSessionCount} variant={variant} />
            </div>
          </div>

          {displayBio ? <p className={`tutor-profile-hero__bio ${surface.body}`}>{displayBio}</p> : null}

          {tutor.phone ? (
            <p className={surface.meta} style={{ marginTop: 10 }}>
              <Icon icon="ph:phone" width={14} style={{ color: '#06b6d4' }} />
              {tutor.phone}
            </p>
          ) : null}

          {tutor.mode !== 'online' && tutor.serviceBarangays.length > 0 ? (
            <div className="tutor-profile-hero__area">
              <TutorServiceAreaDisplay
                serviceBarangays={tutor.serviceBarangays}
                metaClassName={surface.meta}
              />
            </div>
          ) : tutor.location ? (
            <div className="tutor-profile-hero__area">
              <p className={surface.meta}>
                <Icon icon="ph:map-pin" width={14} style={{ color: '#06b6d4' }} />
                {tutor.location}
              </p>
            </div>
          ) : null}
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
          <TutorPublicCredentials
            credentials={approvedCredentials}
            verified
            variant={variant}
          />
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
                ) : booked && bookedAppointmentId && payerId ? (
                  <BookingRequestSuccessPanel
                    appointmentsPath={appointmentsPath}
                    appointmentId={bookedAppointmentId}
                    tutor={tutor}
                    payerId={payerId}
                    variant={variant}
                    onBookAnother={onBookAnother}
                  />
                ) : booked ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <p className={surface.alertSuccess}>Booking request sent!</p>
                    {onBookAnother ? (
                      <button type="button" className="btn-primary" onClick={onBookAnother}>
                        <Icon icon="ph:calendar-plus" width={14} />
                        Book another session
                      </button>
                    ) : null}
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
