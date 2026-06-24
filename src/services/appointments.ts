import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type { Appointment, AppointmentStatus, AppointmentPaymentMethod, AppointmentPaymentStatus } from '@/types/appointment'
import type { TutoringMode } from '@/types/tutor'
import { grantTutorReviewEligibility } from './tutorProfileReviews'
import { grantMessagingEligibility } from './messagingEligibility'
import {
  calculateSessionPayment,
  canTutorConfirmPayment,
  paymentDueAtFromNow,
} from '@/utils/bookingPayment'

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
    sessionHomeAddress: (data.sessionHomeAddress as string | null) ?? null,
    balancePaidAt: (data.balancePaidAt as string | null) ?? null,
    cancellationReason: (data.cancellationReason as string | null) ?? null,
    refundMarkedAt: (data.refundMarkedAt as string | null) ?? null,
    refundMarkedBy: (data.refundMarkedBy as string | null) ?? null,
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
  sessionHomeAddress?: string | null
}

export async function createAppointment(input: CreateAppointmentInput): Promise<string> {
  const durationMinutes = input.durationMinutes ?? 60
  const quote = calculateSessionPayment(input.hourlyRate, durationMinutes, input.mode)
  const paymentDueAt = paymentDueAtFromNow()

  const docRef = await addDoc(collection(db, 'appointments'), {
    tutorId: input.tutorId,
    tutorName: input.tutorName,
    studentId: input.studentId,
    studentName: input.studentName,
    parentId: input.parentId,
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
    sessionHomeAddress: input.sessionHomeAddress ?? null,
    balancePaidAt: null,
    cancellationReason: null,
    refundMarkedAt: null,
    refundMarkedBy: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  const appointmentId = docRef.id

  await grantMessagingEligibility(input.tutorId, input.studentId, appointmentId)
  if (input.parentId) {
    await grantMessagingEligibility(input.tutorId, input.parentId, appointmentId)
  }

  return appointmentId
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

  await updateDoc(doc(db, 'appointments', appointmentId), patch)
}

export async function rescheduleAppointment(
  appointmentId: string,
  scheduledAt: string,
): Promise<void> {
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
  const snapshot = await getDocs(
    query(
      collection(db, 'appointments'),
      where('tutorId', '==', tutorId),
      where('status', '==', 'completed'),
    ),
  )
  return snapshot.size
}

export async function getTutorBookedSlots(tutorId: string): Promise<Appointment[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'appointments'),
      where('tutorId', '==', tutorId),
      where('status', 'in', ['pending', 'confirmed', 'completed']),
    ),
  )
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
}

export async function getTutorAppointments(tutorId: string): Promise<Appointment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('tutorId', '==', tutorId)),
  )
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
}

export async function getStudentAppointments(studentId: string): Promise<Appointment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('studentId', '==', studentId)),
  )
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
}

export async function getParentAppointments(parentId: string): Promise<Appointment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('parentId', '==', parentId)),
  )
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
}

export async function getAppointmentById(appointmentId: string): Promise<Appointment | null> {
  const snapshot = await getDoc(doc(db, 'appointments', appointmentId))
  if (!snapshot.exists()) return null
  return mapAppointment(snapshot.id, snapshot.data())
}

export async function hasAppointmentBetween(uidA: string, uidB: string): Promise<boolean> {
  return (await getSharedAppointmentId(uidA, uidB)) != null
}

export async function getSharedAppointmentId(uidA: string, uidB: string): Promise<string | null> {
  const [asTutor, asStudent, asParent] = await Promise.all([
    getDocs(query(collection(db, 'appointments'), where('tutorId', '==', uidA))),
    getDocs(query(collection(db, 'appointments'), where('studentId', '==', uidA))),
    getDocs(query(collection(db, 'appointments'), where('parentId', '==', uidA))),
  ])

  const appointments = [
    ...asTutor.docs.map((docSnap) => mapAppointment(docSnap.id, docSnap.data())),
    ...asStudent.docs.map((docSnap) => mapAppointment(docSnap.id, docSnap.data())),
    ...asParent.docs.map((docSnap) => mapAppointment(docSnap.id, docSnap.data())),
  ]

  const unique = new Map(appointments.map((appointment) => [appointment.id, appointment]))

  for (const appointment of unique.values()) {
    const related = new Set(
      [appointment.tutorId, appointment.studentId, appointment.parentId].filter(
        (id): id is string => Boolean(id),
      ),
    )
    if (related.has(uidA) && related.has(uidB)) {
      return appointment.id
    }
  }

  return null
}
