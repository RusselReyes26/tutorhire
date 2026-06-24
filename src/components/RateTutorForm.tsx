import { type FormEvent, useEffect, useState } from 'react'
import { getRatingForAppointment, submitTutorRating } from '@/services/ratings'
import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { TutorRatingDisplay } from './TutorRatingDisplay'

interface RateTutorFormProps {
  appointment: Appointment
  raterId: string
  raterName: string
  raterRole: 'student' | 'parent'
}

export function RateTutorForm({
  appointment,
  raterId,
  raterName,
  raterRole,
}: RateTutorFormProps) {
  const [existing, setExisting] = useState<TutorRating | null>(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    getRatingForAppointment(appointment.id, raterId)
      .then(setExisting)
      .finally(() => setLoading(false))
  }, [appointment.id, raterId])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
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
      setMessage('Thanks for your feedback!')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="mt-2 text-xs text-slate-400">Checking rating...</p>
  }

  if (existing) {
    return (
      <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3">
        <p className="text-xs font-medium text-green-800">Your rating</p>
        <div className="mt-1">
          <TutorRatingDisplay averageRating={existing.rating} ratingCount={1} />
        </div>
        {existing.comment && (
          <p className="mt-2 text-sm text-green-900">{existing.comment}</p>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-medium text-slate-800">Rate {appointment.tutorName}</p>
      <p className="mt-1 text-xs text-slate-500">How was your completed session?</p>

      <div className="mt-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            className={`text-2xl transition ${
              value <= rating ? 'text-amber-500' : 'text-slate-300 hover:text-amber-300'
            }`}
            aria-label={`${value} star${value === 1 ? '' : 's'}`}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment..."
        className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {message && <p className="mt-2 text-xs text-green-600">{message}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {submitting ? 'Submitting...' : 'Submit rating'}
      </button>
    </form>
  )
}
