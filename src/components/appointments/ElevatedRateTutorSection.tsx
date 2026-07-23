import { Icon } from '@iconify/react'
import { useEffect, useState, type FormEvent } from 'react'
import { getRatingForAppointment, submitTutorRating } from '@/services/ratings'
import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import { getRatingLabel } from '@/utils/appointmentDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'

interface ElevatedRateTutorSectionProps {
  appointment: Appointment
  raterId: string
  raterName: string
  raterRole: 'student' | 'parent'
  onRated?: () => void
}

function renderStars(rating: number) {
  return Array.from({ length: 5 }, (_, index) => (
    <span
      key={index}
      style={{ fontSize: 13, color: index < rating ? '#f59e0b' : 'var(--text-ghost)' }}
    >
      ★
    </span>
  ))
}

export function ElevatedRateTutorSection({
  appointment,
  raterId,
  raterName,
  raterRole,
  onRated,
}: ElevatedRateTutorSectionProps) {
  const showToast = useDashboardShellToast()
  const [existing, setExisting] = useState<TutorRating | null>(null)
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getRatingForAppointment(appointment.id, raterId)
      .then(setExisting)
      .finally(() => setLoading(false))
  }, [appointment.id, raterId])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (rating < 1) {
      showToast('Please select a star rating first', 'ph:warning')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await submitTutorRating({
        appointmentId: appointment.id,
        tutorId: appointment.tutorId,
        tutorName: appointment.tutorName,
        raterId,
        raterName,
        raterRole,
        rating,
        comment,
      })
      const saved = await getRatingForAppointment(appointment.id, raterId)
      setExisting(saved)
      showToast('Rating submitted! Thank you for your feedback.', 'ph:star-fill')
      onRated?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="appt-card-footer">
        <p style={{ fontSize: 12, color: 'var(--text-faint)' }}>Checking rating...</p>
      </div>
    )
  }

  if (existing) {
    if (existing.comment) {
      return (
        <div className="appt-card-footer">
          <div className="appt-existing-rating">
            <div className="appt-existing-stars">{renderStars(existing.rating)}</div>
            <p className="appt-existing-review">&ldquo;{existing.comment}&rdquo;</p>
          </div>
        </div>
      )
    }

    return (
      <div className="appt-card-footer">
        <div className="appt-rated-summary" style={{ width: '100%' }}>
          <div className="appt-rated-stars">{renderStars(existing.rating)}</div>
          <div className="appt-rated-label">Your rating</div>
        </div>
      </div>
    )
  }

  const displayRating = hoverRating || rating

  return (
    <div className="appt-card-footer">
      <form onSubmit={handleSubmit}>
        <div className="appt-rating-header">
          <Icon icon="ph:star-fill" width={16} style={{ color: '#f59e0b' }} />
          <span className="appt-rating-title">Private session feedback</span>
          <span className="appt-rating-subtitle">
            — Helps the tutor improve · also counts toward their public rating · {appointment.subject}
          </span>
        </div>

        <div className="appt-rating-stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className={`appt-rating-star-btn${value <= displayRating ? ' filled' : ''}`}
              onClick={() => setRating(value)}
              onMouseEnter={() => setHoverRating(value)}
              onMouseLeave={() => setHoverRating(0)}
              aria-label={`${value} star${value === 1 ? '' : 's'}`}
            >
              ★
            </button>
          ))}
          <span
            className="appt-rating-label"
            style={displayRating > 0 ? { color: '#f59e0b' } : undefined}
          >
            {getRatingLabel(displayRating)}
          </span>
        </div>

        <textarea
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience (optional)..."
          className="appt-textarea"
        />

        {error && (
          <p style={{ marginBottom: 12, fontSize: 12, color: '#f43f5e' }}>{error}</p>
        )}

        <div className="appt-rating-submit-row">
          <button type="submit" className="appt-book-btn" disabled={submitting}>
            <Icon icon="ph:paper-plane-tilt-fill" width={13} />
            {submitting ? 'Submitting...' : 'Submit Rating'}
          </button>
        </div>
      </form>
    </div>
  )
}
