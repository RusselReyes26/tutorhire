import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { BookingPaymentTermsCheckbox } from '@/components/booking/BookingPaymentTermsCheckbox'
import { RosarioAddressFields } from '@/components/location/RosarioAddressFields'
import { TUTORING_MODES } from '@/constants/tutors'
import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingPayment'
import { PARENT_FIRST_BOOKING_ACK_LABEL } from '@/constants/platformLegal'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { MEETING_PLACE_OPTIONS, ROSARIO_ADDRESS_INCOMPLETE_MESSAGE, type MeetingPlace } from '@/constants/rosarioLocation'
import { useAuth } from '@/context/AuthContext'
import { createAppointment, getTutorBookedSlots } from '@/services/appointments'
import { getParentBookingEligibility } from '@/services/parentBooking'
import { getLinkedStudents, type LinkedStudent } from '@/services/parents'
import { getStudentSelfServiceEligibility, type StudentSelfServiceEligibility } from '@/services/studentSafety'
import { getStudentProfile, saveStudentRosarioAddress } from '@/services/students'
import { acknowledgeParentBookingPolicy } from '@/services/users'
import type { TutorProfile, TutoringMode } from '@/types/tutor'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import { calculateSessionPayment } from '@/utils/bookingPayment'
import {
  BOOKING_LEAD_MINUTES,
  earliestBookableStart,
  generateBookableSlots,
  isBookableStartTime,
  isWithinTutorAvailability,
  toDatetimeLocalValue,
} from '@/utils/scheduling'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { formatMeetingPlaceLabel, formatRosarioAddress, formatServedBarangaysList, sortServedBarangays, tutorServesBarangay } from '@/utils/rosarioAddress'
import { isTutorBookable } from '@/utils/verification'
import { needsParentBookingPolicyAck } from '@/utils/platformLegal'

function meetingPlaceOptions(tutor: TutorProfile): { value: MeetingPlace; label: string }[] {
  return MEETING_PLACE_OPTIONS.filter((option) => tutor.meetingPlaces.includes(option.value))
}

interface BookSessionFormProps {
  tutor: TutorProfile
  onSuccess: (appointmentId: string) => void
  variant?: UiVariant
  previewDisabled?: boolean
}

function defaultManualDateTime(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(10, 0, 0, 0)
  const earliest = earliestBookableStart()
  return toDatetimeLocalValue(date.getTime() < earliest.getTime() ? earliest : date)
}

export function BookSessionForm({ tutor, onSuccess, variant = 'default', previewDisabled = false }: BookSessionFormProps) {
  const { profile, refreshProfile } = useAuth()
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
  const [parentBookingAcknowledged, setParentBookingAcknowledged] = useState(false)
  const [meetingPlace, setMeetingPlace] = useState<MeetingPlace>('student_home')
  const [studentBarangay, setStudentBarangay] = useState('')
  const [studentAddressLine, setStudentAddressLine] = useState('')
  const [loadingHomeAddress, setLoadingHomeAddress] = useState(false)
  const [profileBarangayUnavailable, setProfileBarangayUnavailable] = useState<string | null>(null)
  const [studentEligibility, setStudentEligibility] = useState<StudentSelfServiceEligibility | null>(null)
  const [loadingStudentEligibility, setLoadingStudentEligibility] = useState(false)
  const [childEligibility, setChildEligibility] = useState<StudentSelfServiceEligibility | null>(null)
  const [loadingChildEligibility, setLoadingChildEligibility] = useState(false)
  const [parentEligibility, setParentEligibility] = useState<Awaited<ReturnType<typeof getParentBookingEligibility>> | null>(null)
  const [loadingParentEligibility, setLoadingParentEligibility] = useState(false)

  const isParent = profile?.role === 'parent'
  const isStudent = profile?.role === 'student'
  const showParentBookingAck = isParent && needsParentBookingPolicyAck(profile)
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
      .catch((err) => {
        console.warn('Could not load linked students for booking form', err)
      })
      .finally(() => setLoadingStudents(false))
  }, [profile, isParent, previewDisabled])

  useEffect(() => {
    if (previewDisabled || !profile || !isParent) {
      setParentEligibility(null)
      return
    }

    let cancelled = false
    setLoadingParentEligibility(true)
    getParentBookingEligibility(profile.uid)
      .then((eligibility) => {
        if (!cancelled) setParentEligibility(eligibility)
      })
      .catch((err) => {
        console.warn('Could not load parent booking eligibility', err)
      })
      .finally(() => {
        if (!cancelled) setLoadingParentEligibility(false)
      })

    return () => {
      cancelled = true
    }
  }, [profile, isParent, previewDisabled])

  useEffect(() => {
    if (previewDisabled || !profile || !isStudent) return

    setLoadingStudentEligibility(true)
    getStudentSelfServiceEligibility(profile.uid)
      .then(setStudentEligibility)
      .catch((err) => {
        console.warn('Could not load student booking eligibility', err)
      })
      .finally(() => setLoadingStudentEligibility(false))
  }, [profile, isStudent, previewDisabled])

  useEffect(() => {
    if (previewDisabled || !profile || !isParent || !selectedStudentId) {
      setChildEligibility(null)
      return
    }

    let cancelled = false
    setLoadingChildEligibility(true)
    Promise.all([
      getStudentSelfServiceEligibility(selectedStudentId),
      getParentBookingEligibility(profile.uid, selectedStudentId),
    ])
      .then(([child, parent]) => {
        if (!cancelled) {
          setChildEligibility(child)
          setParentEligibility(parent)
        }
      })
      .catch((err) => {
        console.warn('Could not load child booking eligibility', err)
      })
      .finally(() => {
        if (!cancelled) setLoadingChildEligibility(false)
      })

    return () => {
      cancelled = true
    }
  }, [profile, isParent, previewDisabled, selectedStudentId])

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
        console.warn('Could not load tutor booked slots', err)
        setUseManual(true)
      })
      .finally(() => setLoadingSlots(false))
  }, [tutor, previewDisabled])

  const bookingStudentId = isParent ? selectedStudentId : profile?.uid ?? ''
  const availableMeetingPlaces = meetingPlaceOptions(tutor)
  const singleMeetingPlace = availableMeetingPlaces.length === 1
  const servedBarangays = useMemo(
    () => sortServedBarangays(tutor.serviceBarangays ?? []),
    [tutor.serviceBarangays],
  )
  const isStudentHomeBooking = mode === 'home' && meetingPlace === 'student_home'
  const trimmedStudentBarangay = studentBarangay.trim()
  const studentBarangayServed =
    trimmedStudentBarangay.length > 0 && tutorServesBarangay(tutor, trimmedStudentBarangay)
  const homeAddressReady =
    !isStudentHomeBooking ||
    (servedBarangays.length > 0 &&
      trimmedStudentBarangay.length > 0 &&
      studentAddressLine.trim().length > 0 &&
      studentBarangayServed)

  useEffect(() => {
    if (mode !== 'home' || availableMeetingPlaces.length === 0) return
    if (!availableMeetingPlaces.some((option) => option.value === meetingPlace)) {
      setMeetingPlace(availableMeetingPlaces[0]!.value)
    }
  }, [availableMeetingPlaces, meetingPlace, mode])

  useEffect(() => {
    if (previewDisabled || mode !== 'home' || !bookingStudentId) {
      setStudentBarangay('')
      setStudentAddressLine('')
      setProfileBarangayUnavailable(null)
      return
    }

    let cancelled = false
    setLoadingHomeAddress(true)

    getStudentProfile(bookingStudentId)
      .then((studentProfile) => {
        if (cancelled) return
        const savedBarangay = studentProfile?.barangay?.trim() ?? ''
        if (savedBarangay && tutorServesBarangay(tutor, savedBarangay)) {
          setStudentBarangay(savedBarangay)
          setProfileBarangayUnavailable(null)
        } else if (savedBarangay) {
          setStudentBarangay('')
          setProfileBarangayUnavailable(savedBarangay)
        } else {
          setStudentBarangay('')
          setProfileBarangayUnavailable(null)
        }
        setStudentAddressLine(studentProfile?.addressLine ?? '')
      })
      .catch(() => {
        if (!cancelled) {
          setStudentBarangay('')
          setStudentAddressLine('')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHomeAddress(false)
      })

    return () => {
      cancelled = true
    }
  }, [bookingStudentId, mode, previewDisabled, tutor.serviceBarangays])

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
      const eligibility =
        parentEligibility ?? (await getParentBookingEligibility(profile.uid, selectedStudentId))
      if (!eligibility.canBook) {
        setError(eligibility.reason ?? 'You cannot book sessions for this student right now.')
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
    if (!isBookableStartTime(chosenTime, new Date(), tutor.demoAccount ? 0 : BOOKING_LEAD_MINUTES)) {
      setError(
        tutor.demoAccount
          ? 'That time has already passed. Pick a later slot.'
          : `That time has already passed (or starts within ${BOOKING_LEAD_MINUTES} minutes). Pick a later slot.`,
      )
      return
    }
    if (!isWithinTutorAvailability(chosenTime, 60, tutor.availability)) {
      setError(
        'That time is outside this tutor’s weekly availability. Pick an available slot or another time within their hours.',
      )
      return
    }

    if (!termsAccepted) {
      setError('Please accept the booking payment and cancellation terms.')
      return
    }

    if (showParentBookingAck && !parentBookingAcknowledged) {
      setError('Please confirm parent booking responsibilities before your first booking.')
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
      let appointmentMeetingPlace: MeetingPlace | null = null
      let sessionBarangay: string | null = null
      let sessionAddressLine: string | null = null
      let sessionAddress: string | null = null

      if (mode === 'home') {
        if (availableMeetingPlaces.length === 0) {
          setError('This tutor has not finished home-session settings yet.')
          setSubmitting(false)
          return
        }

        appointmentMeetingPlace = meetingPlace
        if (!tutor.meetingPlaces.includes(appointmentMeetingPlace)) {
          setError('The tutor does not offer the selected meeting place.')
          setSubmitting(false)
          return
        }

        if (appointmentMeetingPlace === 'student_home') {
          const barangay = studentBarangay.trim()
          const addressLine = studentAddressLine.trim()
          if (!barangay || !addressLine) {
            setError(ROSARIO_ADDRESS_INCOMPLETE_MESSAGE)
            setSubmitting(false)
            return
          }
          if (!tutorServesBarangay(tutor, barangay)) {
            setError(
              `This tutor does not serve ${barangay}. They serve: ${formatServedBarangaysList(servedBarangays)}.`,
            )
            setSubmitting(false)
            return
          }

          try {
            await saveStudentRosarioAddress(studentId, barangay, addressLine)
          } catch (err) {
            // Parents may only patch address fields; never block booking if profile save fails.
            // The session address is still stored on the appointment location doc.
            if (!isParent) {
              setError(getFirebaseErrorMessage(err, { context: 'booking' }))
              setSubmitting(false)
              return
            }
            console.warn('Could not save student home address before parent booking', err)
          }

          sessionBarangay = barangay
          sessionAddressLine = addressLine
          sessionAddress = formatRosarioAddress(barangay, addressLine)
        } else {
          if (!tutor.barangay.trim() || !tutor.addressLine.trim()) {
            setError('Tutor home address is not set up yet. Choose another meeting place.')
            setSubmitting(false)
            return
          }
          sessionBarangay = tutor.barangay
          sessionAddressLine = tutor.addressLine
          sessionAddress = formatRosarioAddress(tutor.barangay, tutor.addressLine)
        }
      }

      const appointmentId = await createAppointment({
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
        meetingPlace: appointmentMeetingPlace,
        sessionBarangay,
        sessionAddressLine,
        sessionAddress,
      })
      if (showParentBookingAck) {
        try {
          await acknowledgeParentBookingPolicy(profile.uid)
          await refreshProfile()
        } catch (err) {
          console.warn('Parent booking policy ack failed after booking was created', err)
        }
      }
      setMessage('')
      onSuccess(appointmentId)
    } catch (err) {
      setError(getFirebaseErrorMessage(err, { context: 'booking' }))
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

  if (loadingSlots || (isParent && (loadingStudents || loadingParentEligibility)) || (isStudent && loadingStudentEligibility)) {
    return (
      <p className={elevated ? shell.loadingText : 'text-sm text-slate-500'}>
        Loading available times...
      </p>
    )
  }

  if (!bookable) {
    return null
  }

  if (isParent && parentEligibility && !parentEligibility.verified) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Parent verification required</p>
        <p className="mt-1">{parentEligibility.reason}</p>
        <Link to="/parent/verification" className="mt-3 inline-block font-medium text-brand-700 underline">
          Complete verification →
        </Link>
      </div>
    )
  }

  if (isParent && linkedStudents.length === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Link a student first</p>
        <p className="mt-1">
          Add your child&apos;s student account and wait for them to confirm the link before booking.
        </p>
        <Link to="/parent/children" className="mt-3 inline-block font-medium text-brand-700 underline">
          Manage children →
        </Link>
      </div>
    )
  }

  if (isStudent && studentEligibility && !studentEligibility.canBook) {
    const profilePath = studentEligibility.birthdateMissing || studentEligibility.teenConsentMissing
      ? '/student/eligibility-setup'
      : '/student/settings'
    const title = studentEligibility.suspended
      ? 'Booking temporarily suspended'
      : studentEligibility.teenConsentMissing
        ? 'Parental permission required'
        : studentEligibility.birthdateMissing
          ? 'Complete your profile'
          : studentEligibility.requiresParentLink
            ? 'Parent link required'
            : 'Booking not available'
    return (
      <div className={elevated ? shell.alertWarning : 'rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'}>
        <p className="font-medium">{title}</p>
        <p className="mt-1">{studentEligibility.reason}</p>
        {!studentEligibility.suspended &&
        (studentEligibility.birthdateMissing || studentEligibility.teenConsentMissing) ? (
          <Link
            to={profilePath}
            className={elevated ? 'student-link' : 'mt-3 inline-block font-medium text-brand-700 underline'}
            style={elevated ? { display: 'inline-block', marginTop: 12 } : undefined}
          >
            Complete eligibility setup →
          </Link>
        ) : !studentEligibility.suspended && studentEligibility.requiresParentLink ? (
          <>
            <Link
              to="/student/settings"
              className={elevated ? 'student-link' : 'mt-3 inline-block font-medium text-brand-700 underline'}
              style={elevated ? { display: 'inline-block', marginTop: 12 } : undefined}
            >
              Confirm parent link in Settings →
            </Link>
            <p className="mt-2" style={{ fontSize: 12, opacity: 0.9 }}>
              Your parent must complete verification and send a link request from My children.
            </p>
          </>
        ) : null}
      </div>
    )
  }

  if (
    isParent &&
    selectedStudentId &&
    ((childEligibility && !childEligibility.canBook) ||
      (parentEligibility && !parentEligibility.canBook))
  ) {
    const childName = linkedStudents.find((s) => s.uid === selectedStudentId)?.displayName ?? 'This student'
    const reason = parentEligibility?.reason ?? childEligibility?.reason
    return (
      <div className={elevated ? shell.alertWarning : 'rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'}>
        <p className="font-medium">
          {childEligibility?.suspended ? `${childName} cannot book right now` : 'Booking not available'}
        </p>
        <p className="mt-1">{reason}</p>
      </div>
    )
  }

  if (isParent && selectedStudentId && loadingChildEligibility) {
    return <p className="text-sm text-slate-600">Checking booking eligibility…</p>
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
            min={toDatetimeLocalValue(earliestBookableStart())}
            value={manualDateTime}
            onChange={(e) => setManualDateTime(e.target.value)}
            className={inputClass}
          />
          <p className={elevated ? 'tutor-form-hint student-form-hint' : 'mt-1 text-xs text-slate-500'}>
            Must fall within this tutor’s weekly availability and not overlap an existing session.
          </p>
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
              Pay <strong>₱{quote.amountRequiredNow}</strong> deposit ({BOOKING_HOME_DEPOSIT_PERCENT}% of session fee)
              within 24 hours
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

      {showParentBookingAck && (
        <label className={`flex items-start gap-3 text-sm${elevated ? ' tutor-form-hint' : ''}`}>
          <input
            type="checkbox"
            checked={parentBookingAcknowledged}
            onChange={(e) => setParentBookingAcknowledged(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            required
          />
          <span style={{ color: 'var(--text-secondary, #475569)', lineHeight: 1.55 }}>
            {PARENT_FIRST_BOOKING_ACK_LABEL}{' '}
            <Link to={STUDENT_ELIGIBILITY_PATH} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 hover:underline">
              Student eligibility policy
            </Link>
          </span>
        </label>
      )}

      {mode === 'home' && availableMeetingPlaces.length > 0 && (
        <div>
          <label htmlFor="meetingPlace" className={labelClass}>
            Meeting place
          </label>
          <select
            id="meetingPlace"
            value={meetingPlace}
            onChange={(e) => setMeetingPlace(e.target.value as MeetingPlace)}
            className={selectClass}
            disabled={singleMeetingPlace}
          >
            {availableMeetingPlaces.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {singleMeetingPlace && (
            <p className={elevated ? 'tutor-form-hint student-form-hint' : 'text-xs text-slate-500'} style={{ marginTop: 6 }}>
              This tutor only offers {formatMeetingPlaceLabel(meetingPlace).toLowerCase()} sessions.
            </p>
          )}
        </div>
      )}

      {mode === 'home' && meetingPlace === 'student_home' && (
        <RosarioAddressFields
          barangay={studentBarangay}
          addressLine={studentAddressLine}
          onBarangayChange={(value) => {
            setStudentBarangay(value)
            if (profileBarangayUnavailable) setProfileBarangayUnavailable(null)
          }}
          onAddressLineChange={setStudentAddressLine}
          disabled={loadingHomeAddress}
          required
          barangayOptions={servedBarangays}
          labelClass={labelClass}
          inputClass={inputClass}
          selectClass={selectClass}
          textareaClass={textareaClass}
          hintClass={elevated ? 'tutor-form-hint student-form-hint' : 'text-xs text-slate-500 mt-1'}
          barangayId="booking-student-barangay"
          addressLineId="booking-student-address-line"
        />
      )}

      {isStudentHomeBooking && servedBarangays.length === 0 && (
        <p className={elevated ? shell.alertWarning : 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'}>
          This tutor has not listed home-service barangays yet. Try online sessions or another tutor.
        </p>
      )}

      {isStudentHomeBooking && profileBarangayUnavailable && (
        <p className={elevated ? shell.alertWarning : 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'}>
          {isParent ? "Your child's" : 'Your'} saved barangay <strong>{profileBarangayUnavailable}</strong> is
          outside this tutor&apos;s service area. They serve:{' '}
          <strong>{formatServedBarangaysList(servedBarangays)}</strong>. Select a served barangay below or{' '}
          <Link
            to={`/tutors?barangay=${encodeURIComponent(profileBarangayUnavailable)}`}
            className={elevated ? shell.link : 'font-medium text-brand-700 underline'}
          >
            find tutors in {profileBarangayUnavailable}
          </Link>
          .
        </p>
      )}

      {isStudentHomeBooking && studentBarangayServed && (
        <p className={elevated ? shell.alertSuccess : 'rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800'}>
          <Icon icon="ph:check-circle-fill" width={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
          This tutor serves <strong>{trimmedStudentBarangay}</strong>.
        </p>
      )}

      {mode === 'home' && meetingPlace === 'tutor_home' && (
        <p className={elevated ? 'tutor-form-hint student-form-hint' : 'text-xs text-slate-500'}>
          The tutor&apos;s home address in Rosario will appear after you submit the{' '}
          {BOOKING_HOME_DEPOSIT_PERCENT}% deposit or the booking is confirmed.
        </p>
      )}

      {mode === 'home' && meetingPlace === 'student_home' && (
        <p className={elevated ? 'tutor-form-hint student-form-hint' : 'text-xs text-slate-500'}>
          Saved on the student profile for future bookings. Shared with the tutor only after the{' '}
          {BOOKING_HOME_DEPOSIT_PERCENT}% deposit is submitted or the booking is confirmed.
        </p>
      )}

      {error && <p className={elevated ? shell.alertError : 'text-sm text-red-600'}>{error}</p>}
      {message && <p className={elevated ? shell.alertSuccess : 'text-sm text-green-600'}>{message}</p>}

      <button
        type="submit"
        disabled={submitting || !homeAddressReady}
        className={elevated ? 'btn-primary' : 'w-full rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60'}
        style={elevated ? { width: '100%', justifyContent: 'center' } : undefined}
      >
        {submitting ? 'Sending request...' : 'Request booking'}
      </button>
    </form>
  )
}
