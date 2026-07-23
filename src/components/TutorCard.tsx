import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { FindTutorStatusBadge } from '@/components/findTutors/FindTutorStatusBadge'
import { TutorRatingDisplay } from '@/components/TutorRatingDisplay'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { formatTutoringMode } from '@/constants/tutors'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant } from '@/types/ui'
import type { TutorProfile, TutoringMode } from '@/types/tutor'
import { getFindTutorCardTone } from '@/utils/findTutors'
import { formatTutorServiceArea } from '@/utils/rosarioAddress'
import { getDisplayableTutorBio } from '@/utils/tutorProfileDisplay'
import { isTutorBookable } from '@/utils/verification'

interface TutorCardProps {
  tutor: TutorProfile
  detailPath: string
  variant?: UiVariant
}

function TutorModeLabel({ mode }: { mode: TutoringMode }) {
  if (mode === 'online') {
    return (
      <>
        <Icon icon="ph:video-camera" width={12} style={{ color: '#06b6d4' }} />
        {formatTutoringMode(mode)}
      </>
    )
  }

  if (mode === 'home') {
    return (
      <>
        <Icon icon="ph:map-pin" width={12} style={{ color: '#f59e0b' }} />
        {formatTutoringMode(mode)}
      </>
    )
  }

  return (
    <>
      <Icon icon="ph:arrows-left-right" width={12} style={{ color: '#8b5cf6' }} />
      {formatTutoringMode(mode)}
    </>
  )
}

function unavailableMessage(tutor: TutorProfile): string {
  if (tutor.verificationStatus === 'pending_review') {
    return 'Awaiting verification'
  }
  return 'Not accepting bookings'
}

export function TutorCard({ tutor, detailPath, variant = 'default' }: TutorCardProps) {
  const displayBio = getDisplayableTutorBio(tutor.bio)

  if (isElevatedVariant(variant)) {
    const tone = getFindTutorCardTone(tutor)
    const bookable = isTutorBookable(tutor)

    return (
      <article className={`find-tutor-card${bookable ? '' : ' is-dimmed'}`}>
        <div className="find-tutor-card-body">
          <div className="find-tutor-card-header">
            <div className="find-tutor-card-identity">
              <Link to={detailPath} className="find-tutor-card-avatar" aria-label={`View ${tutor.displayName}`}>
                <TutorProfileAvatar tutor={tutor} alt="" className="h-full w-full object-cover" />
              </Link>
              <div style={{ minWidth: 0 }}>
                <Link to={detailPath} className="find-tutor-card-name">
                  {tutor.displayName}
                </Link>
                {(tutor.serviceBarangays.length > 0 || tutor.barangay) && (
                  <div className="find-tutor-card-location">
                    <Icon icon="ph:map-pin" width={10} />
                    {formatTutorServiceArea(tutor)}
                  </div>
                )}
              </div>
            </div>
            <FindTutorStatusBadge tone={tone} />
          </div>

          {displayBio ? <p className="find-tutor-card-bio">{displayBio}</p> : null}

          <div className="find-tutor-subject-chips">
            {tutor.subjects.map((subject) => (
              <span key={subject} className="find-tutor-subject-chip">
                {subject}
              </span>
            ))}
          </div>

          <div className="find-tutor-card-stats">
            <TutorRatingDisplay
              averageRating={tutor.averageRating}
              ratingCount={tutor.ratingCount}
              variant={variant}
            />
          </div>
        </div>

        <div className="find-tutor-card-footer">
          <div>
            <div className="find-tutor-card-rate">
              <span className="find-tutor-card-rate-currency">₱</span>
              {tutor.hourlyRate.toLocaleString()}
              <span className="find-tutor-card-rate-unit">/hr</span>
            </div>
            <div className="find-tutor-card-mode">
              <TutorModeLabel mode={tutor.mode} />
            </div>
          </div>

          {bookable ? (
            <Link to={detailPath} className="find-tutor-book-btn">
              <Icon icon="ph:calendar-plus" width={14} />
              Book
            </Link>
          ) : (
            <div className="find-tutor-card-unavailable-msg">{unavailableMessage(tutor)}</div>
          )}
        </div>
      </article>
    )
  }

  return (
    <Link
      to={detailPath}
      className="group block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] transition hover:border-brand-200 hover:shadow-[var(--shadow-card-hover)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <TutorProfileAvatar
            tutor={tutor}
            alt=""
            className="h-11 w-11 shrink-0 rounded-xl object-cover"
          />
          <div>
            <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{tutor.displayName}</h3>
            <p className="mt-0.5 text-sm text-slate-500">{formatTutoringMode(tutor.mode)}</p>
          </div>
        </div>
      </div>

      <TutorRatingDisplay averageRating={tutor.averageRating} ratingCount={tutor.ratingCount} />

      {!isTutorBookable(tutor) && (
        <p className="mt-2 text-xs font-medium text-amber-700">
          {tutor.verificationStatus === 'pending_review'
            ? 'Applied — not live yet. Booking opens after admin approval.'
            : 'Not live yet — not available for booking'}
        </p>
      )}

      {displayBio ? (
        <p className="mt-3 line-clamp-2 text-sm text-slate-600">{displayBio}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {tutor.subjects.slice(0, 4).map((subject) => (
          <span
            key={subject}
            className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700"
          >
            {subject}
          </span>
        ))}
        {tutor.subjects.length > 4 && (
          <span className="text-xs text-slate-500">+{tutor.subjects.length - 4} more</span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm font-semibold text-brand-700">₱{tutor.hourlyRate}/hr</span>
        {(tutor.serviceBarangays.length > 0 || tutor.barangay) && (
          <span className="text-xs text-slate-500">{formatTutorServiceArea(tutor)}</span>
        )}
      </div>
    </Link>
  )
}
