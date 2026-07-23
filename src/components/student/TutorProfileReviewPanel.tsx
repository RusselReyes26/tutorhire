import { Icon } from '@iconify/react'
import { useEffect, useState, type FormEvent } from 'react'
import { submitTutorProfileReview } from '@/services/tutorProfileReviews'
import type { TutorProfileReview } from '@/types/tutorProfileReview'
import { getRatingLabel } from '@/utils/appointmentDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface TutorProfileReviewPanelProps {
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  studentGrade: string
  existingReview: TutorProfileReview | null
  onSaved: (review: TutorProfileReview) => void
  onCancel?: () => void
  compact?: boolean
}

function renderStars(rating: number, size = 13) {
  return Array.from({ length: 5 }, (_, index) => (
    <span
      key={index}
      style={{ fontSize: size, color: index < rating ? '#f59e0b' : 'var(--text-ghost)' }}
    >
      ★
    </span>
  ))
}

export function TutorProfileReviewPanel({
  tutorId,
  tutorName,
  studentId,
  studentName,
  studentGrade,
  existingReview,
  onSaved,
  onCancel,
  compact = false,
}: TutorProfileReviewPanelProps) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(existingReview?.rating ?? 0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState(existingReview?.comment ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setRating(existingReview?.rating ?? 0)
    setComment(existingReview?.comment ?? '')
  }, [existingReview])

  const displayRating = hoverRating || rating
  const isEditing = open || !existingReview

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (rating < 1) {
      setError('Please select a star rating.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const saved = await submitTutorProfileReview({
        tutorId,
        tutorName,
        studentId,
        studentName,
        studentGrade,
        rating,
        comment,
      })
      onSaved(saved)
      setOpen(false)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (existingReview && !isEditing) {
    return (
      <div className="tutor-review-student-summary">
        <div className="tutor-review-student-stars">{renderStars(existingReview.rating)}</div>
        {existingReview.comment ? (
          <p className="tutor-review-student-comment">&ldquo;{existingReview.comment}&rdquo;</p>
        ) : null}
        <button
          type="button"
          className="btn-ghost"
          style={{ padding: '5px 12px', fontSize: 11, marginTop: 8 }}
          onClick={() => setOpen(true)}
        >
          <Icon icon="ph:pencil-simple" width={12} />
          Edit review
        </button>
      </div>
    )
  }

  if (!open && existingReview) return null

  return (
    <div className={`tutor-review-form-wrap${compact ? ' compact' : ''}`}>
      <form onSubmit={handleSubmit} className="tutor-review-form">
        <div className="tutor-review-form-header">
          <Icon icon="ph:star-fill" style={{ color: '#f59e0b', fontSize: 16 }} />
          <span className="tutor-review-form-title">
            {existingReview ? 'Edit your tutor review' : 'Review this tutor'}
          </span>
          <span className="tutor-review-form-subtitle">— {tutorName}</span>
        </div>
        <p className="tutor-review-form-hint">
          Public profile review (one per tutor). Session feedback on Appointments is separate and
          also counts toward the tutor&apos;s star average.
        </p>

        <div className="tutor-review-form-stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className={`tutor-review-star-btn${value <= displayRating ? ' filled' : ''}`}
              onClick={() => setRating(value)}
              onMouseEnter={() => setHoverRating(value)}
              onMouseLeave={() => setHoverRating(0)}
              aria-label={`${value} star${value === 1 ? '' : 's'}`}
            >
              ★
            </button>
          ))}
          <span
            className="tutor-review-form-label"
            style={displayRating > 0 ? { color: '#f59e0b' } : undefined}
          >
            {getRatingLabel(displayRating)}
          </span>
        </div>

        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience with this tutor (optional)..."
          className="profile-input"
        />

        {error && <p className="tutor-review-form-error">{error}</p>}

        <div className="tutor-review-form-actions">
          {onCancel || existingReview ? (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setOpen(false)
                setRating(existingReview?.rating ?? 0)
                setComment(existingReview?.comment ?? '')
                setError('')
                onCancel?.()
              }}
            >
              Cancel
            </button>
          ) : null}
          <button type="submit" className="btn-primary" disabled={submitting}>
            <Icon icon="ph:paper-plane-tilt-fill" width={13} />
            {submitting ? 'Saving...' : existingReview ? 'Update Review' : 'Submit Review'}
          </button>
        </div>
      </form>
    </div>
  )
}

export function TutorProfileReviewStars({ rating }: { rating: number }) {
  return <span className="tutor-review-inline-stars">{renderStars(rating, 11)}</span>
}
