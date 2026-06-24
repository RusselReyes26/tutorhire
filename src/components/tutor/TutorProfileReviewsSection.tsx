import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { listTutorProfileReviews } from '@/services/tutorProfileReviews'
import type { TutorProfileReview } from '@/types/tutorProfileReview'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'
import '@/styles/tutor-reviews.css'

interface TutorProfileReviewsSectionProps {
  tutorId: string
  variant?: UiVariant
}

function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function renderStars(rating: number) {
  return Array.from({ length: 5 }, (_, index) => (
    <span
      key={index}
      style={{ color: index < rating ? '#f59e0b' : 'var(--text-ghost)' }}
    >
      ★
    </span>
  ))
}

export function TutorProfileReviewsSection({
  tutorId,
  variant = 'student',
}: TutorProfileReviewsSectionProps) {
  const [reviews, setReviews] = useState<TutorProfileReview[]>([])
  const [loading, setLoading] = useState(true)
  const prefix = shellPrefix(variant)
  const sectionClass = prefix ? `glass-card ${prefix}-detail-section` : 'glass-card'
  const titleClass = prefix ? `${prefix}-detail-section-title` : 'text-lg font-semibold'

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    listTutorProfileReviews(tutorId)
      .then((data) => {
        if (!cancelled) setReviews(data)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tutorId])

  return (
    <section className={sectionClass}>
      <h3 className={titleClass} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon icon="ph:star-fill" style={{ color: '#f59e0b', fontSize: 16 }} />
        Student Reviews
        {reviews.length > 0 && (
          <span className="tutor-reviews-count-badge">{reviews.length}</span>
        )}
      </h3>

      {loading ? (
        <p className="tutor-reviews-empty">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="tutor-reviews-empty">
          No profile reviews yet. Students can leave a review after completing a session.
        </p>
      ) : (
        <div className="tutor-reviews-list">
          {reviews.map((review) => {
            const showIdentity = review.showStudentIdentity !== false
            const displayName = showIdentity ? review.studentName : 'Anonymous Student'
            const displayGrade = showIdentity ? review.studentGrade : 'Student'

            return (
            <article key={review.id} className="tutor-review-card">
              <div className="tutor-review-card-head">
                <div className="tutor-review-card-identity">
                  <div className="tutor-review-card-avatar">
                    {displayName
                      .trim()
                      .split(/\s+/)
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div className="tutor-review-card-name">{displayName}</div>
                    <div className="tutor-review-card-meta">
                      {displayGrade}
                      <span style={{ color: 'var(--text-ghost)' }}> · </span>
                      {formatReviewDate(review.updatedAt || review.createdAt)}
                    </div>
                  </div>
                </div>
                <div className="tutor-review-card-stars" aria-label={`${review.rating} out of 5 stars`}>
                  {renderStars(review.rating)}
                </div>
              </div>
              {review.comment ? (
                <p className="tutor-review-card-comment">&ldquo;{review.comment}&rdquo;</p>
              ) : null}
            </article>
          )})}
        </div>
      )}
    </section>
  )
}
