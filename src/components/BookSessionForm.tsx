import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookingPaymentTermsCheckbox } from '@/components/booking/BookingPaymentTermsCheckbox'
import { TUTORING_MODES } from '@/constants/tutors'
import { BOOKING_DEPOSIT_AMOUNT } from '@/constants/bookingPayment'
import { useAuth } from '@/context/AuthContext'
import { createAppointment, getTutorBookedSlots } from '@/services/appointments'
import { getLinkedStudents, type LinkedStudent } from '@/services/parents'
import { getStudentSelfServiceEligibility, type StudentSelfServiceEligibility } from '@/services/studentSafety'
import { getStudentProfile, saveStudentHomeAddress } from '@/services/students'
import type { TutorProfile, TutoringMode } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import { calculateSessionPayment } from '@/utils/bookingPayment'
import { generateBookableSlots } from '@/utils/scheduling'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { isTutorBookable } from '@/utils/verification'

interface BookSessionFormProps {
  tutor: TutorProfile
  onSuccess: () => void
  variant?: UiVariant
  previewDisabled?: boolean
}

function defaultManualDateTime(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(10, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T10:00`
}

export function BookSessionForm({ tutor, onSuccess, variant = 'default', previewDisabled = false }: BookSessionFormProps) {
  const { profile } = useAuth()
  const [subject, setSubject] = useState(tutor.subjects[0] ?? '')
  const [mode, setMode] = useState<TutoringMode>(
    tutor.mode === 'both' ? 'online' : tutor.mode,
  )
  const [scheduledAt, setScheduledAt] = useState('')
  const [manualDateTime, setManualDateTime] = useState(defaultManualDateTime)
  const [useManual, setUseManual] = useState(false)
  const [notes, setNotes] = useState('')
  const [slots, setSlots] = useState<{ value: string; label: string }[]>([])
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [linkedStudents, setLinkedStudents] = useState<LinkedStudent[]>([])
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [homeAddress, setHomeAddress] = useState('')
  const [loadingHomeAddress, setLoadingHomeAddress] = useState(false)
  const [studentEligibility, setStudentEligibility] = useState<StudentSelfServiceEligibility | null>(null)
  const [loadingStudentEligibility, setLoadingStudentEligibility] = useState(false)

  const isParent = profile?.role === 'parent'
  const isStudent = profile?.role === 'student'
  const hasAvailability = tutor.availability.length > 0
  const bookable = isTutorBookable(tutor)

  useEffect(() => {
    if (previewDisabled) {
      setLoadingSlots(false)
      return
    }
    if (!profile || !isParent) return

    setLoadingStudents(true)
    getLinkedStudents(profile.uid)
      .then((students) => {
        setLinkedStudents(students)
        if (students[0]) setSelectedStudentId(students[0].uid)
      })
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoadingStudents(false))
  }, [profile, isParent, previewDisabled])

  useEffect(() => {
    if (previewDisabled || !profile || !isStudent) return

    setLoadingStudentEligibility(true)
    getStudentSelfServiceEligibility(profile.uid)
      .then(setStudentEligibility)
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoadingStudentEligibility(false))
  }, [profile, isStudent, previewDisabled])

  useEffect(() => {
    if (previewDisabled) {
      setLoadingSlots(false)
      return
    }
    getTutorBookedSlots(tutor.uid)
      .then((booked) => {
        const available = generateBookableSlots(tutor.availability, booked)
        setSlots(available)
        if (available[0]) {
          setScheduledAt(available[0].value)
          setUseManual(false)
        } else {
          setUseManual(true)
        }
      })
      .catch((err) => {
        setError(getFirebaseErrorMessage(err))
        setUseManual(true)
      })
      .finally(() => setLoadingSlots(false))
  }, [tutor, previewDisabled])

  const bookingStudentId = isParent ? selectedStudentId : profile?.uid ?? ''

  useEffect(() => {
    if (previewDisabled || mode !== 'home' || !bookingStudentId) {
      setHomeAddress('')
      return
    }

    let cancelled = false
    setLoadingHomeAddress(true)

    getStudentProfile(bookingStudentId)
      .then((studentProfile) => {
        if (!cancelled) setHomeAddress(studentProfile?.address?.trim() ?? '')
      })
      .catch(() => {
        if (!cancelled) setHomeAddress('')
      })
      .finally(() => {
        if (!cancelled) setLoadingHomeAddress(false)
      })

    return () => {
      cancelled = true
    }
  }, [bookingStudentId, mode, previewDisabled])

  const modeOptions =
    tutor.mode === 'both'
      ? TUTORING_MODES.filter((m) => m.value !== 'both')
      : TUTORING_MODES.filter((m) => m.value === tutor.mode)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return

    if (isStudent) {
      const eligibility = studentEligibility ?? (await getStudentSelfServiceEligibility(profile.uid))
      if (!eligibility.canBook) {
        setError(eligibility.reason ?? 'You cannot book sessions yet.')
        return
      }
    }

    if (isParent) {
      if (linkedStudents.length === 0) {
        setError('Link a student account before booking.')
        return
      }
      if (!selectedStudentId) {
        setError('Please select which child this session is for.')
        return
      }
    }

    const chosenTime =
      useManual || slots.length === 0
        ? new Date(manualDateTime).toISOString()
        : scheduledAt
    if (!chosenTime || Number.isNaN(new Date(chosenTime).getTime())) {
      setError('Please pick a valid date and time.')
      return
    }

    if (!termsAccepted) {
      setError('Please accept the booking payment and cancellation terms.')
      return
    }

    setSubmitting(true)
    setError('')
    setMessage('')

    try {
      const student = isParent
        ? linkedStudents.find((s) => s.uid === selectedStudentId)
        : null
      const studentId = isParent ? selectedStudentId : profile.uid
      let sessionHomeAddress: string | null = null

      if (mode === 'home') {
        sessionHomeAddress = homeAddress.trim()
        if (!sessionHomeAddress) {
          setError('Enter the home address where the tutor should visit.')
          setSubmitting(false)
          return
        }

        try {
          await saveStudentHomeAddress(studentId, sessionHomeAddress)
        } catch (err) {
          setError(getFirebaseErrorMessage(err))
          setSubmitting(false)
          return
        }
      }

      await createAppointment({
        tutorId: tutor.uid,
        tutorName: tutor.displayName,
        studentId,
        studentName: isParent ? (student?.displayName ?? '') : profile.displayName,
        parentId: isParent ? profile.uid : null,
        subject,
        mode,
        scheduledAt: chosenTime,
        notes: notes.trim(),
        hourlyRate: tutor.hourlyRate,
        termsAcceptedBy: profile.uid,
        sessionHomeAddress,
      })
      setMessage(
        'Booking request sent! Submit GCash/Maya payment within 24 hours on your Appointments page.',
      )
      onSuccess()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const elevated = isElevatedVariant(variant)
  const shell = shellClasses(variant)
  const labelClass = shell.label
  const inputClass = shell.input
  const selectClass = shell.select
  const textareaClass = shell.textarea
  const previewMode =
    tutor.mode === 'both' ? 'online' : tutor.mode
  const previewSubject = tutor.subjects[0] ?? 'Subject'

  if (previewDisabled) {
    return (
      <form className="space-y-4" onSubmit={(event) => event.preventDefault()} aria-hidden>
        <div>
          <label className={labelClass}>Subject</label>
          <select disabled className={selectClass} value={previewSubject}>
            <option>{previewSubject}</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Session mode</label>
          <select disabled className={selectClass} value={previewMode}>
            <option>{TUTORING_MODES.find((m) => m.value === previewMode)?.label ?? previewMode}</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Date & time</label>
          <input type="datetime-local" disabled className={inputClass} value={defaultManualDateTime()} readOnly />
        </div>
        <div>
          <label className={labelClass}>Notes (optional)</label>
          <textarea
            disabled
            rows={2}
            className={textareaClass}
            placeholder="Topics to cover, special requests..."
            readOnly
          />
        </div>
        <p className={elevated ? 'tutor-form-hint student-form-hint' : 'text-sm text-slate-500'}>
          Estimated cost:{' '}
          {elevated ? (
            <strong>₱{tutor.hourlyRate}</strong>
          ) : (
            <span className="font-semibold text-brand-700">₱{tutor.hourlyRate}</span>
          )}{' '}
          (1 hour)
        </p>
        <button
          type="button"
          disabled
          className={elevated ? 'btn-primary' : 'w-full rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white disabled:opacity-60'}
          style={elevated ? { width: '100%', justifyContent: 'center' } : undefined}
        >
          Request booking
        </button>
      </form>
    )
  }

  if (loadingSlots || (isParent && loadingStudents) || (isStudent && loadingStudentEligibility)) {
    return (
      <p className={elevated ? shell.loadingText : 'text-sm text-slate-500'}>
        Loading available times...
      </p>
    )
  }

  if (!bookable) {
    return null
  }

  if (isParent && linkedStudents.length === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Link a student first</p>
        <p className="mt-1">
          Add your child&apos;s student account before booking a session on their behalf.
        </p>
        <Link to="/parent/children" className="mt-3 inline-block font-medium text-brand-700 underline">
          Manage children →
        </Link>
      </div>
    )
  }

  if (isStudent && studentEligibility && !studentEligibility.canBook) {
    const profilePath = '/student/profile'
    return (
      <div className={elevated ? shell.alertWarning : 'rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'}>
        <p className="font-medium">Parent approval required</p>
        <p className="mt-1">{studentEligibility.reason}</p>
        {studentEligibility.birthdateMissing ? (
          <Link
            to={profilePath}
            className={elevated ? 'student-link' : 'mt-3 inline-block font-medium text-brand-700 underline'}
            style={elevated ? { display: 'inline-block', marginTop: 12 } : undefined}
          >
            Complete your profile →
          </Link>
        ) : (
          <p className="mt-2" style={{ fontSize: 12, opacity: 0.9 }}>
            Your parent can link your account from their dashboard under My children.
          </p>
        )}
      </div>
    )
  }

  if (!hasAvailability) {
    return (
      <p className={elevated ? shell.alertWarning : 'text-sm text-amber-700'}>
        This tutor has not set their weekly availability yet. Pick another tutor or check back later.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {slots.length === 0 && (
        <div className={elevated ? shell.alertWarning : 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800'}>
          No auto-generated slots right now (times may be booked or already passed). Pick a custom
          date and time below.
        </div>
      )}

      {slots.length > 0 && (
        elevated ? (
          <div className="student-form-toggle">
            <button
              type="button"
              onClick={() => setUseManual(false)}
              className={`student-form-toggle-btn${!useManual ? ' active' : ''}`}
            >
              Available slots
            </button>
            <button
              type="button"
              onClick={() => setUseManual(true)}
              className={`student-form-toggle-btn${useManual ? ' active' : ''}`}
            >
              Pick custom time
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setUseManual(false)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                !useManual ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Available slots
            </button>
            <button
              type="button"
              onClick={() => setUseManual(true)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                useManual ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Pick custom time
            </button>
          </div>
        )
      )}

      {isParent && linkedStudents.length > 0 && (
        <div>
          <label htmlFor="student" className={labelClass}>
            Book for
          </label>
          <select
            id="student"
            required
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className={selectClass}
          >
            {linkedStudents.map((student) => (
              <option key={student.uid} value={student.uid}>
                {student.displayName}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="subject" className={labelClass}>
          Subject
        </label>
        <select
          id="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className={selectClass}
        >
          {tutor.subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="mode" className={labelClass}>
          Session mode
        </label>
        <select
          id="mode"
          value={mode}
          onChange={(e) => setMode(e.target.value as TutoringMode)}
          className={selectClass}
        >
          {modeOptions.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {!useManual && slots.length > 0 ? (
        <div>
          <label htmlFor="slot" className={labelClass}>
            Date & time
          </label>
          <select
            id="slot"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className={selectClass}
          >
            {slots.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div>
          <label htmlFor="manual" className={labelClass}>
            Date & time
          </label>
          <input
            id="manual"
            type="datetime-local"
            required
            value={manualDateTime}
            onChange={(e) => setManualDateTime(e.target.value)}
            className={inputClass}
          />
        </div>
      )}

      <div>
        <label htmlFor="notes" className={labelClass}>
          Notes (optional)
        </label>
        <textarea
          id="notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Topics to cover, special requests..."
          className={textareaClass}
        />
      </div>

      <p className={elevated ? 'tutor-form-hint student-form-hint' : 'text-sm text-slate-500'}>
        {(() => {
          const quote = calculateSessionPayment(tutor.hourlyRate, 60, mode)
          if (mode === 'online') {
            return (
              <>
                Pay <strong>₱{quote.amountRequiredNow}</strong> (full session fee) within 24 hours after booking.
              </>
            )
          }
          return (
            <>
              Pay <strong>₱{quote.amountRequiredNow}</strong> deposit within 24 hours
              {quote.balanceDue > 0 ? (
                <>
                  {' '}
                  · Balance <strong>₱{quote.balanceDue}</strong> at home
                </>
              ) : null}
            </>
          )
        })()}
      </p>

      <BookingPaymentTermsCheckbox checked={termsAccepted} onChange={setTermsAccepted} />

      {mode === 'home' && (
        <div>
          <label htmlFor="homeAddress" className={labelClass}>
            Home address
          </label>
          <textarea
            id="homeAddress"
            rows={2}
            required
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
            placeholder={
              isParent
                ? 'Street, barangay, and landmarks for the home visit'
                : 'Your home address for the tutor visit'
            }
            className={textareaClass}
            disabled={loadingHomeAddress}
          />
          <p className={elevated ? 'tutor-form-hint student-form-hint' : 'text-xs text-slate-500'} style={{ marginTop: 6 }}>
            {loadingHomeAddress
              ? 'Loading saved address...'
              : `Saved on the student profile for future bookings. Shared with the tutor only after the ₱${BOOKING_DEPOSIT_AMOUNT} deposit is submitted or the booking is confirmed.`}
          </p>
        </div>
      )}

      {error && <p className={elevated ? shell.alertError : 'text-sm text-red-600'}>{error}</p>}
      {message && <p className={elevated ? shell.alertSuccess : 'text-sm text-green-600'}>{message}</p>}

      <button
        type="submit"
        disabled={submitting}
        className={elevated ? 'btn-primary' : 'w-full rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60'}
        style={elevated ? { width: '100%', justifyContent: 'center' } : undefined}
      >
        {submitting ? 'Sending request...' : 'Request booking'}
      </button>
    </form>
  )
}
