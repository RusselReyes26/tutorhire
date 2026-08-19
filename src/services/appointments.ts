import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore'
import { BOOKING_TERMS_VERSION } from '@/constants/platformLegal'
import { FirebaseError } from 'firebase/app'
import { auth, db } from './firebase'
import type { MeetingPlace } from '@/constants/rosarioLocation'
import type { Appointment, AppointmentStatus, AppointmentPaymentMethod, AppointmentPaymentStatus } from '@/types/appointment'
import type { TutoringMode } from '@/types/tutor'
import { formatRosarioAddress } from '@/utils/rosarioAddress'
import { grantTutorReviewEligibility } from './tutorProfileReviews'
import { grantMessagingEligibility } from './messagingEligibility'
import { getConfirmedLinksForParent } from './parentStudentLinks'
import { syncStudentGuardianFields } from './students'
import {
  calculateAgeFromBirthdate,
  computeRequiresParentGuardian,
  normalizeStudentBirthdate,
  studentNeedsTeenParentConsent,
} from '@/utils/studentSafety'
import {
  calculateSessionPayment,
  canTutorConfirmPayment,
  paymentDueAtFromNow,
  stripGatedSessionAddress,
} from '@/utils/bookingPayment'
import { SESSION_CANCEL_REASON } from '@/constants/sessionOutcome'
import {
  refundDeadlineFromNow,
  shouldAutoStartTutorFaultRefund,
} from '@/utils/refundFlow'
import { isSessionEnded } from '@/utils/appointmentDisplay'
import type { AvailabilitySlot } from '@/types/tutor'
import {
  BOOKING_LEAD_MINUTES,
  findOverlappingAppointment,
  isBookableStartTime,
  isWithinTutorAvailability,
} from '@/utils/scheduling'
import { hasLinkedParent } from './parents'
import {
  applySessionLocationToAppointment,
  getAppointmentSessionLocation,
  setAppointmentSessionLocation,
} from './appointmentSessionLocations'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function normalizePaymentStatus(
  data: Record<string, unknown>,
  status: AppointmentStatus,
): AppointmentPaymentStatus {
  const raw = data.paymentStatus as AppointmentPaymentStatus | undefined
  if (raw) return raw
  if (status === 'confirmed' || status === 'completed') return 'paid'
  return 'unpaid'
}

function mapAppointmentPaymentFields(
  data: Record<string, unknown>,
  status: AppointmentStatus,
) {
  const paymentStatus = normalizePaymentStatus(data, status)
  const sessionFee = Number(data.sessionFee) || 0

  return {
    hourlyRate: Number(data.hourlyRate) || 0,
    sessionFee,
    amountRequiredNow: Number(data.amountRequiredNow) || sessionFee,
    balanceDue: Number(data.balanceDue) || 0,
    paymentStatus,
    paymentMethod: (data.paymentMethod as AppointmentPaymentMethod | null) ?? null,
    paymentProofUrl: (data.paymentProofUrl as string | null) ?? null,
    paymentReference: (data.paymentReference as string | null) ?? null,
    paymentDueAt: (data.paymentDueAt as string) ?? new Date(0).toISOString(),
    paymentSubmittedAt: (data.paymentSubmittedAt as string | null) ?? null,
    termsAcceptedAt: (data.termsAcceptedAt as string | null) ?? null,
    termsAcceptedBy: (data.termsAcceptedBy as string | null) ?? null,
    termsVersion: (data.termsVersion as string | null) ?? null,
    meetingPlace: (data.meetingPlace as MeetingPlace | null) ?? null,
    sessionBarangay: (data.sessionBarangay as string | null) ?? null,
    sessionAddressLine: (data.sessionAddressLine as string | null) ?? null,
    sessionAddress: (data.sessionAddress as string | null) ?? null,
    sessionHomeAddress: (data.sessionHomeAddress as string | null) ?? null,
    balancePaidAt: (data.balancePaidAt as string | null) ?? null,
    cancellationReason: (data.cancellationReason as string | null) ?? null,
    refundStatus: (data.refundStatus as Appointment['refundStatus']) ?? null,
    refundRequestedAt: (data.refundRequestedAt as string | null) ?? null,
    refundRequestedBy: (data.refundRequestedBy as string | null) ?? null,
    refundDeadlineAt: (data.refundDeadlineAt as string | null) ?? null,
    refundConfirmDeadlineAt: (data.refundConfirmDeadlineAt as string | null) ?? null,
    refundProofUrl: (data.refundProofUrl as string | null) ?? null,
    refundProofReference: (data.refundProofReference as string | null) ?? null,
    refundProofMethod: (data.refundProofMethod as AppointmentPaymentMethod | null) ?? null,
    refundProofSubmittedAt: (data.refundProofSubmittedAt as string | null) ?? null,
    refundConfirmedAt: (data.refundConfirmedAt as string | null) ?? null,
    refundConfirmedBy: (data.refundConfirmedBy as string | null) ?? null,
    refundDisputedAt: (data.refundDisputedAt as string | null) ?? null,
    refundDisputeNote: (data.refundDisputeNote as string | null) ?? null,
    refundMarkedAt: (data.refundMarkedAt as string | null) ?? null,
    refundMarkedBy: (data.refundMarkedBy as string | null) ?? null,
    refundDismissedAt: (data.refundDismissedAt as string | null) ?? null,
    refundDismissedBy: (data.refundDismissedBy as string | null) ?? null,
    videoSessionClosedAt: data.videoSessionClosedAt
      ? toIsoString(data.videoSessionClosedAt)
      : null,
    videoSessionClosedBy: (data.videoSessionClosedBy as string | null) ?? null,
    demoJoinAnytime: data.demoJoinAnytime === true,
  }
}

export function mapAppointment(id: string, data: Record<string, unknown>): Appointment {
  const status = (data.status as AppointmentStatus) ?? 'pending'
  return {
    id,
    tutorId: (data.tutorId as string) ?? '',
    tutorName: (data.tutorName as string) ?? '',
    studentId: (data.studentId as string) ?? '',
    studentName: (data.studentName as string) ?? '',
    parentId: (data.parentId as string | null) ?? null,
    subject: (data.subject as string) ?? '',
    mode: (data.mode as TutoringMode) ?? 'online',
    scheduledAt: toIsoString(data.scheduledAt),
    durationMinutes: (data.durationMinutes as number) ?? 60,
    status,
    notes: (data.notes as string) ?? '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    ...mapAppointmentPaymentFields(data, status),
  }
}

export interface CreateAppointmentInput {
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  parentId: string | null
  subject: string
  mode: TutoringMode
  scheduledAt: string
  durationMinutes?: number
  notes?: string
  hourlyRate: number
  termsAcceptedBy: string
  meetingPlace?: MeetingPlace | null
  sessionBarangay?: string | null
  sessionAddressLine?: string | null
  sessionAddress?: string | null
  /** @deprecated Use sessionAddress */
  sessionHomeAddress?: string | null
}

async function assertBookingAllowed(input: CreateAppointmentInput): Promise<void> {
  const tutorSnap = await getDoc(doc(db, 'tutors', input.tutorId))
  const tutorData = tutorSnap.data()
  if (
    !tutorSnap.exists() ||
    tutorData?.verified !== true
  ) {
    throw new Error('This tutor is not verified yet and cannot accept new bookings.')
  }
  if (
    tutorData?.verificationStatus &&
    tutorData.verificationStatus !== 'approved'
  ) {
    throw new Error('This tutor is not verified yet and cannot accept new bookings.')
  }

  const tutorSuspendedUntil = Number(tutorData?.suspendedUntilMs ?? 0)
  if (tutorSuspendedUntil > Date.now()) {
    throw new Error('This tutor is temporarily unavailable for new bookings.')
  }

  const studentUserSnap = await getDoc(doc(db, 'users', input.studentId))
  const studentSuspendedUntil = Number(studentUserSnap.data()?.suspendedUntilMs ?? 0)
  if (studentSuspendedUntil > Date.now()) {
    throw new Error('You cannot book sessions while your account is suspended.')
  }

  try {
    // Only the student can rewrite guardian flags on students/{id}. Parents must not
    // call this — Firestore only allows parents to update address fields.
    if (!input.parentId) {
      await syncStudentGuardianFields(input.studentId)
    }
  } catch (err) {
    if (err instanceof FirebaseError && err.code === 'permission-denied') {
      throw new Error(
        'Could not update your student age profile before booking. Open My Profile → Edit → Save, then try again.',
      )
    }
    throw err
  }

  if (!input.parentId) {
    const studentSnap = await getDoc(doc(db, 'students', input.studentId))
    if (!studentSnap.exists()) {
      throw new Error('Complete your student profile before booking a session.')
    }

    const studentData = studentSnap.data()
    const birthdate =
      normalizeStudentBirthdate(String(studentData.birthdate ?? '')) ??
      String(studentData.birthdate ?? '').trim()
    if (!birthdate || calculateAgeFromBirthdate(birthdate) == null) {
      throw new Error('Add your date of birth in Account Settings before booking a session.')
    }

    if (
      studentNeedsTeenParentConsent({
        birthdate,
        parentConsentAcceptedAt: (studentData.parentConsentAcceptedAt as string | null) ?? null,
      })
    ) {
      throw new Error(
        'Confirm parental permission in Account Settings before booking a session.',
      )
    }

    // Ages 6–14 only — 18+ adults never need a parent link.
    if (computeRequiresParentGuardian(birthdate)) {
      const linked = await hasLinkedParent(input.studentId)
      if (!linked) {
        throw new Error(
          'A parent must link your account before you can book tutors. Ask your parent to link you from their account.',
        )
      }
    }
    return
  }

  const parentSnap = await getDoc(doc(db, 'users', input.parentId))
  if (!parentSnap.exists() || parentSnap.data()?.role !== 'parent') {
    throw new Error('Only verified parent accounts can book on behalf of a student.')
  }

  if (parentSnap.data()?.parentVerificationStatus !== 'approved') {
    throw new Error('Complete parent ID verification before booking sessions for your child.')
  }

  const linkSnap = await getDoc(
    doc(db, 'parentStudentLinks', `${input.parentId}_${input.studentId}`),
  )
  if (!linkSnap.exists() || linkSnap.data()?.status !== 'confirmed') {
    throw new Error('This student must confirm your link request before you can book on their behalf.')
  }

  // Parents can read the linked student's profile; ensure booking rules will pass.
  const studentSnap = await getDoc(doc(db, 'students', input.studentId))
  if (!studentSnap.exists()) {
    throw new Error(
      'This student needs to open My Profile once so their student profile is ready for booking.',
    )
  }
  const studentBirthdate =
    normalizeStudentBirthdate(String(studentSnap.data()?.birthdate ?? '')) ??
    String(studentSnap.data()?.birthdate ?? '').trim()
  if (!studentBirthdate || calculateAgeFromBirthdate(studentBirthdate) == null) {
    throw new Error(
      'This student must save a date of birth on their profile before you can book for them.',
    )
  }
}

async function assertScheduleAvailable(
  input: {
    tutorId: string
    studentId: string
    scheduledAt: string
    durationMinutes: number
  },
  options?: { excludeAppointmentId?: string },
): Promise<void> {
  const tutorSnap = await getDoc(doc(db, 'tutors', input.tutorId))
  if (!tutorSnap.exists()) {
    throw new Error('Tutor profile not found.')
  }

  const availability = (tutorSnap.data()?.availability as AvailabilitySlot[] | undefined) ?? []
  if (availability.length === 0) {
    throw new Error('This tutor has not set their weekly availability yet.')
  }
  if (!isWithinTutorAvailability(input.scheduledAt, input.durationMinutes, availability)) {
    throw new Error(
      'That time is outside the tutor’s weekly availability. Pick an available slot or another time within their hours.',
    )
  }

  const [tutorBusy, studentBusy] = await Promise.all([
    getTutorBookedSlots(input.tutorId),
    getStudentBookedSlots(input.studentId),
  ])

  if (
    findOverlappingAppointment(input.scheduledAt, input.durationMinutes, tutorBusy, options)
  ) {
    throw new Error(
      'That time overlaps another session for this tutor. Pick a different available slot.',
    )
  }

  if (
    findOverlappingAppointment(input.scheduledAt, input.durationMinutes, studentBusy, options)
  ) {
    throw new Error(
      'That time overlaps another session for this student. Pick a different time.',
    )
  }
}

export interface GetAppointmentOptions {
  /** Strip student home address for tutors until deposit proof or confirmation. */
  tutorView?: boolean
}

async function enrichAppointment(
  appointment: Appointment,
  options: GetAppointmentOptions = {},
): Promise<Appointment> {
  const location = await getAppointmentSessionLocation(appointment.id)
  let enriched = applySessionLocationToAppointment(appointment, location)
  if (options.tutorView) {
    enriched = stripGatedSessionAddress(enriched)
  }
  return enriched
}

async function enrichAppointments(
  appointments: Appointment[],
  options: GetAppointmentOptions = {},
): Promise<Appointment[]> {
  return Promise.all(appointments.map((appointment) => enrichAppointment(appointment, options)))
}

async function diagnoseBookingPermissionDenied(
  input: CreateAppointmentInput,
): Promise<string> {
  const parts: string[] = []
  const authUid = auth.currentUser?.uid ?? '(not signed in)'
  parts.push(`auth=${authUid}`)
  parts.push(`studentId=${input.studentId}`)
  parts.push(`parentId=${input.parentId ?? 'none'}`)
  parts.push(`studentMatch=${authUid === input.studentId}`)
  parts.push(`parentMatch=${Boolean(input.parentId && authUid === input.parentId)}`)

  try {
    const tutorSnap = await getDoc(doc(db, 'tutors', input.tutorId))
    const tutor = tutorSnap.data()
    if (!tutorSnap.exists()) parts.push('tutor profile missing')
    else {
      parts.push(`tutor.verified=${String(tutor?.verified)}`)
      parts.push(`tutor.status=${String(tutor?.verificationStatus)}`)
      parts.push(`tutor.suspendedUntilMs=${JSON.stringify(tutor?.suspendedUntilMs ?? null)}`)
    }
  } catch {
    parts.push('could not read tutor')
  }

  try {
    const studentSnap = await getDoc(doc(db, 'students', input.studentId))
    const student = studentSnap.data()
    if (!studentSnap.exists()) parts.push('student profile missing')
    else {
      parts.push(`birthdate=${String(student?.birthdate ?? '(empty)')}`)
      parts.push(`birthYear=${student?.birthYear == null ? '(missing)' : String(student.birthYear)}`)
      parts.push(`requiresParentGuardian=${String(student?.requiresParentGuardian)}`)
      parts.push(`requiresTeenParentConsent=${String(student?.requiresTeenParentConsent)}`)
    }
  } catch {
    parts.push('could not read student')
  }

  try {
    const userSnap = await getDoc(doc(db, 'users', input.studentId))
    const user = userSnap.data()
    if (!userSnap.exists()) parts.push('users doc missing')
    else {
      parts.push(`role=${String(user?.role)}`)
      parts.push(`linkedParentIds=${JSON.stringify(user?.linkedParentIds ?? [])}`)
      parts.push(`user.suspendedUntilMs=${JSON.stringify(user?.suspendedUntilMs ?? null)}`)
    }
  } catch {
    parts.push('could not read users doc')
  }

  if (input.parentId) {
    try {
      const parentSnap = await getDoc(doc(db, 'users', input.parentId))
      const parent = parentSnap.data()
      parts.push(`parent.role=${String(parent?.role)}`)
      parts.push(`parent.verification=${String(parent?.parentVerificationStatus)}`)
    } catch {
      parts.push('could not read parent')
    }
    try {
      const linkSnap = await getDoc(
        doc(db, 'parentStudentLinks', `${input.parentId}_${input.studentId}`),
      )
      parts.push(
        linkSnap.exists()
          ? `link.status=${String(linkSnap.data()?.status)}`
          : 'link missing',
      )
    } catch {
      parts.push('could not read parent link')
    }
  }

  parts.push(`mode=${input.mode}`)
  parts.push(`meetingPlace=${input.meetingPlace ?? 'none'}`)

  if (input.parentId) {
    return (
      'Parent booking was blocked by security rules. ' +
      'Confirm you are verified, the student confirmed your link, and try again. ' +
      `(${parts.join('; ')})`
    )
  }

  return `Booking blocked by security rules (${parts.join('; ')}).`
}

export async function createAppointment(input: CreateAppointmentInput): Promise<string> {
  const durationMinutes = input.durationMinutes ?? 60

  try {
    const tutorLeadSnap = await getDoc(doc(db, 'tutors', input.tutorId))
    const skipBookingLead = tutorLeadSnap.data()?.demoAccount === true
    if (!isBookableStartTime(input.scheduledAt, new Date(), skipBookingLead ? 0 : BOOKING_LEAD_MINUTES)) {
      throw new Error(
        skipBookingLead
          ? 'That session time has already passed. Pick a later slot.'
          : `Session time must be at least ${BOOKING_LEAD_MINUTES} minutes from now. Past times cannot be booked.`,
      )
    }

    await assertBookingAllowed(input)
    await assertScheduleAvailable({
      tutorId: input.tutorId,
      studentId: input.studentId,
      scheduledAt: input.scheduledAt,
      durationMinutes,
    })

    const quote = calculateSessionPayment(input.hourlyRate, durationMinutes, input.mode)
    const paymentDueAt = paymentDueAtFromNow()
    const sessionAddress =
      input.sessionAddress?.trim() ||
      (input.sessionBarangay && input.sessionAddressLine
        ? formatRosarioAddress(input.sessionBarangay, input.sessionAddressLine)
        : input.sessionHomeAddress?.trim() || null)
    const isHomeSession = input.mode === 'home'
    const storeSessionLocation = Boolean(
      isHomeSession &&
        sessionAddress &&
        input.meetingPlace &&
        input.sessionBarangay?.trim() &&
        input.sessionAddressLine?.trim(),
    )

    if (isHomeSession && !storeSessionLocation) {
      throw new Error('Home sessions need a meeting place and complete Rosario address.')
    }

    const appointmentPayload: Record<string, unknown> = {
      tutorId: input.tutorId,
      tutorName: input.tutorName,
      studentId: input.studentId,
      studentName: input.studentName,
      subject: input.subject,
      mode: input.mode,
      scheduledAt: input.scheduledAt,
      durationMinutes,
      notes: input.notes ?? '',
      status: 'pending',
      hourlyRate: input.hourlyRate,
      sessionFee: quote.sessionFee,
      amountRequiredNow: quote.amountRequiredNow,
      balanceDue: quote.balanceDue,
      paymentStatus: 'unpaid',
      paymentMethod: null,
      paymentProofUrl: null,
      paymentReference: null,
      paymentDueAt,
      paymentSubmittedAt: null,
      termsAcceptedAt: new Date().toISOString(),
      termsAcceptedBy: input.termsAcceptedBy,
      termsVersion: BOOKING_TERMS_VERSION,
      meetingPlace: input.meetingPlace ?? null,
      // Home addresses live in appointmentSessionLocations (rules block them on appointments).
      sessionBarangay: isHomeSession ? null : (input.sessionBarangay ?? null),
      sessionAddressLine: isHomeSession ? null : (input.sessionAddressLine ?? null),
      sessionAddress: isHomeSession ? null : sessionAddress,
      sessionHomeAddress: isHomeSession ? null : sessionAddress,
      hasSessionLocation: storeSessionLocation,
      balancePaidAt: null,
      cancellationReason: null,
      refundStatus: null,
      refundRequestedAt: null,
      refundRequestedBy: null,
      refundDeadlineAt: null,
      refundConfirmDeadlineAt: null,
      refundProofUrl: null,
      refundProofReference: null,
      refundProofMethod: null,
      refundProofSubmittedAt: null,
      refundConfirmedAt: null,
      refundConfirmedBy: null,
      refundDisputedAt: null,
      refundDisputeNote: null,
      refundMarkedAt: null,
      refundMarkedBy: null,
      refundDismissedAt: null,
      refundDismissedBy: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    if (input.parentId) {
      appointmentPayload.parentId = input.parentId
    }

    const docRef = await addDoc(collection(db, 'appointments'), appointmentPayload)
    const appointmentId = docRef.id

    if (storeSessionLocation && input.meetingPlace && sessionAddress) {
      try {
        await setAppointmentSessionLocation(appointmentId, {
          meetingPlace: input.meetingPlace,
          sessionBarangay: input.sessionBarangay!.trim(),
          sessionAddressLine: input.sessionAddressLine!.trim(),
          sessionAddress,
          studentId: input.studentId,
          tutorId: input.tutorId,
          parentId: input.parentId,
        })
      } catch (err) {
        if (err instanceof FirebaseError && err.code === 'permission-denied') {
          throw new Error(
            "Booking was created but we couldn't save the home-session address. Open the booking from Appointments and try again, or contact support.",
          )
        }
        throw err
      }
    }

    try {
      await grantMessagingEligibility(input.tutorId, input.studentId, appointmentId)
      if (input.parentId) {
        await grantMessagingEligibility(input.tutorId, input.parentId, appointmentId)
      }
    } catch (err) {
      if (err instanceof FirebaseError && err.code === 'permission-denied') {
        // Appointment exists; messaging can be granted later — don't fail the booking.
        console.warn('Messaging eligibility grant failed after booking', err)
      } else {
        throw err
      }
    }

    return appointmentId
  } catch (err) {
    if (err instanceof FirebaseError && err.code === 'permission-denied') {
      throw new Error(await diagnoseBookingPermissionDenied(input))
    }
    throw err
  }
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus,
): Promise<void> {
  if (status === 'confirmed') {
    const appointment = await getAppointmentById(appointmentId)
    if (!appointment) throw new Error('Appointment not found.')
    if (!canTutorConfirmPayment(appointment)) {
      throw new Error('Payment proof must be submitted before this booking can be confirmed.')
    }
  }

  if (status === 'completed') {
    const appointment = await getAppointmentById(appointmentId)
    if (appointment) {
      await grantTutorReviewEligibility(appointment.tutorId, appointment.studentId)
    }
  }

  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  }

  if (status === 'confirmed') {
    const appointment = await getAppointmentById(appointmentId)
    if (appointment?.mode === 'home' && appointment.balanceDue > 0) {
      patch.paymentStatus = 'balance_due'
    }
  }

  if (status === 'declined') {
    const appointment = await getAppointmentById(appointmentId)
    if (
      appointment &&
      shouldAutoStartTutorFaultRefund({ ...appointment, status: 'declined' })
    ) {
      patch.refundStatus = 'requested'
      patch.refundRequestedAt = new Date().toISOString()
      patch.refundRequestedBy = appointment.parentId ?? appointment.studentId
      patch.refundDeadlineAt = refundDeadlineFromNow()
    }
  }

  await updateDoc(doc(db, 'appointments', appointmentId), patch)
}

function assertPostSessionOutcome(appointment: Appointment): void {
  if (appointment.status !== 'confirmed') {
    throw new Error('Only confirmed sessions can be closed with an outcome.')
  }
  if (appointment.demoJoinAnytime) {
    throw new Error('This defense demo session stays open — it cannot be marked complete.')
  }
  if (!isSessionEnded(appointment.scheduledAt, appointment.durationMinutes)) {
    throw new Error('Wait until the scheduled session time has ended.')
  }
}

/** Tutor confirms the session took place. */
export async function completeDeliveredAppointment(appointmentId: string): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  assertPostSessionOutcome(appointment)

  await grantTutorReviewEligibility(appointment.tutorId, appointment.studentId)

  await updateDoc(doc(db, 'appointments', appointmentId), {
    status: 'completed',
    cancellationReason: null,
    updatedAt: serverTimestamp(),
  })
}

/** Student did not attend — tutor keeps the deposit; no refund. */
export async function markAppointmentStudentNoShow(appointmentId: string): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  assertPostSessionOutcome(appointment)

  await updateDoc(doc(db, 'appointments', appointmentId), {
    status: 'cancelled',
    cancellationReason: SESSION_CANCEL_REASON.studentNoShow,
    updatedAt: serverTimestamp(),
  })
}

/**
 * Tutor could not / did not deliver the session — cancel and auto-start
 * deposit refund when payment was already submitted (same as paid decline).
 */
export async function cancelAppointmentWithStudentRefund(
  appointmentId: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  assertPostSessionOutcome(appointment)

  const patch: Record<string, unknown> = {
    status: 'cancelled',
    cancellationReason: SESSION_CANCEL_REASON.tutorCancelled,
    updatedAt: serverTimestamp(),
  }

  const forRefundCheck: Appointment = {
    ...appointment,
    status: 'cancelled',
    cancellationReason: SESSION_CANCEL_REASON.tutorCancelled,
  }
  if (shouldAutoStartTutorFaultRefund(forRefundCheck)) {
    patch.refundStatus = 'requested'
    patch.refundRequestedAt = new Date().toISOString()
    patch.refundRequestedBy = appointment.parentId ?? appointment.studentId
    patch.refundDeadlineAt = refundDeadlineFromNow()
  }

  await updateDoc(doc(db, 'appointments', appointmentId), patch)
}

export async function rescheduleAppointment(
  appointmentId: string,
  scheduledAt: string,
): Promise<void> {
  if (!isBookableStartTime(scheduledAt)) {
    throw new Error(
      `New session time must be at least ${BOOKING_LEAD_MINUTES} minutes from now.`,
    )
  }

  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')

  await assertScheduleAvailable(
    {
      tutorId: appointment.tutorId,
      studentId: appointment.studentId,
      scheduledAt,
      durationMinutes: appointment.durationMinutes,
    },
    { excludeAppointmentId: appointmentId },
  )

  await updateDoc(doc(db, 'appointments', appointmentId), {
    scheduledAt,
    status: 'pending',
    paymentStatus: 'unpaid',
    paymentMethod: null,
    paymentProofUrl: null,
    paymentReference: null,
    paymentSubmittedAt: null,
    paymentDueAt: paymentDueAtFromNow(),
    cancellationReason: null,
    updatedAt: serverTimestamp(),
  })
}

export async function countTutorCompletedSessions(tutorId: string): Promise<number> {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'appointments'),
        where('tutorId', '==', tutorId),
        where('status', '==', 'completed'),
      ),
    )
    return snapshot.size
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return 0
    }
    throw error
  }
}

export async function getTutorBookedSlots(tutorId: string): Promise<Appointment[]> {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'appointments'),
        where('tutorId', '==', tutorId),
        where('status', 'in', ['pending', 'confirmed']),
      ),
    )
    return snapshot.docs
      .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return []
    }
    throw error
  }
}

export async function getStudentBookedSlots(studentId: string): Promise<Appointment[]> {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'appointments'),
        where('studentId', '==', studentId),
        where('status', 'in', ['pending', 'confirmed']),
      ),
    )
    return snapshot.docs
      .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return []
    }
    throw error
  }
}

export async function getTutorAppointments(tutorId: string): Promise<Appointment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('tutorId', '==', tutorId)),
  )
  const mapped = snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  return enrichAppointments(mapped, { tutorView: true })
}

export async function getStudentAppointments(studentId: string): Promise<Appointment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('studentId', '==', studentId)),
  )
  const mapped = snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  return enrichAppointments(mapped)
}

export async function getParentAppointments(
  parentId: string,
  options?: { studentIds?: string[] },
): Promise<Appointment[]> {
  // Include bookings the parent placed (parentId) and sessions children booked themselves
  // (studentId on a confirmed link). Student self-bookings often omit parentId.
  const studentIds =
    options?.studentIds ??
    [
      ...new Set(
        (await getConfirmedLinksForParent(parentId)).map((link) => link.studentId).filter(Boolean),
      ),
    ]

  const snapshots = await Promise.all([
    getDocs(query(collection(db, 'appointments'), where('parentId', '==', parentId))),
    ...studentIds.map((studentId) =>
      getDocs(query(collection(db, 'appointments'), where('studentId', '==', studentId))),
    ),
  ])

  const byId = new Map<string, Appointment>()
  for (const snapshot of snapshots) {
    for (const docSnap of snapshot.docs) {
      byId.set(docSnap.id, mapAppointment(docSnap.id, docSnap.data()))
    }
  }

  const mapped = [...byId.values()].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  )
  return enrichAppointments(mapped)
}

export async function getAppointmentById(
  appointmentId: string,
  options: GetAppointmentOptions = {},
): Promise<Appointment | null> {
  const snapshot = await getDoc(doc(db, 'appointments', appointmentId))
  if (!snapshot.exists()) return null
  return enrichAppointment(mapAppointment(snapshot.id, snapshot.data()), options)
}

/** Ends the live video room for every participant (does not mark appointment completed). */
export async function closeVideoSession(appointmentId: string, closedByUid: string): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (appointment.status !== 'confirmed') {
    throw new Error('Only confirmed sessions can end the live video room.')
  }
  if (appointment.videoSessionClosedAt) return

  const isParty =
    closedByUid === appointment.tutorId ||
    closedByUid === appointment.studentId ||
    (appointment.parentId != null && closedByUid === appointment.parentId)
  if (!isParty) throw new Error('You do not have access to end this session.')

  await updateDoc(doc(db, 'appointments', appointmentId), {
    videoSessionClosedAt: serverTimestamp(),
    videoSessionClosedBy: closedByUid,
    updatedAt: serverTimestamp(),
  })
}

export function subscribeToAppointment(
  appointmentId: string,
  onData: (appointment: Appointment | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'appointments', appointmentId),
    async (snapshot) => {
      if (!snapshot.exists()) {
        onData(null)
        return
      }
      try {
        onData(await enrichAppointment(mapAppointment(snapshot.id, snapshot.data())))
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)))
      }
    },
    (error) => onError(error),
  )
}

export async function hasAppointmentBetween(uidA: string, uidB: string): Promise<boolean> {
  return (await getSharedAppointmentId(uidA, uidB)) != null
}

async function appointmentConnectsUsers(
  appointment: Appointment,
  uidA: string,
  uidB: string,
): Promise<boolean> {
  const direct = new Set(
    [appointment.tutorId, appointment.studentId, appointment.parentId].filter(
      (id): id is string => Boolean(id),
    ),
  )
  if (direct.has(uidA) && direct.has(uidB)) return true

  // Parent viewing a child's self-booking (no parentId on the appointment)
  if (appointment.tutorId !== uidA && appointment.tutorId !== uidB) return false
  const other = appointment.tutorId === uidA ? uidB : uidA
  if (other === appointment.studentId) return true

  try {
    const links = await getConfirmedLinksForParent(other)
    return links.some((link) => link.studentId === appointment.studentId)
  } catch {
    return false
  }
}

async function collectAppointmentsInvolvingUser(uid: string): Promise<Map<string, Appointment>> {
  const results = await Promise.allSettled([
    getDocs(query(collection(db, 'appointments'), where('tutorId', '==', uid))),
    getDocs(query(collection(db, 'appointments'), where('studentId', '==', uid))),
    getDocs(query(collection(db, 'appointments'), where('parentId', '==', uid))),
  ])

  const unique = new Map<string, Appointment>()
  for (const result of results) {
    if (result.status !== 'fulfilled') continue
    for (const docSnap of result.value.docs) {
      unique.set(docSnap.id, mapAppointment(docSnap.id, docSnap.data()))
    }
  }

  try {
    const childIds = [
      ...new Set(
        (await getConfirmedLinksForParent(uid)).map((link) => link.studentId).filter(Boolean),
      ),
    ]
    const childResults = await Promise.allSettled(
      childIds.map((studentId) =>
        getDocs(query(collection(db, 'appointments'), where('studentId', '==', studentId))),
      ),
    )
    for (const result of childResults) {
      if (result.status !== 'fulfilled') continue
      for (const docSnap of result.value.docs) {
        unique.set(docSnap.id, mapAppointment(docSnap.id, docSnap.data()))
      }
    }
  } catch {
    // Caller is not a parent or links are unavailable.
  }

  return unique
}

export async function getSharedAppointmentId(uidA: string, uidB: string): Promise<string | null> {
  const unique = await collectAppointmentsInvolvingUser(uidA)

  for (const appointment of unique.values()) {
    if (await appointmentConnectsUsers(appointment, uidA, uidB)) {
      return appointment.id
    }
  }

  return null
}

/** True when both users are on this booking (including linked parent ↔ tutor). */
export async function appointmentUnlocksMessaging(
  appointmentId: string,
  uidA: string,
  uidB: string,
): Promise<boolean> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) return false
  return appointmentConnectsUsers(appointment, uidA, uidB)
}
