import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import type { AppointmentPaymentMethod, AppointmentPaymentStatus } from '@/types/appointment'
import { db } from './firebase'
import { getAppointmentById } from './appointments'
import { uploadAppointmentPaymentProof } from './storage'

export async function submitAppointmentPaymentProof(input: {
  appointmentId: string
  payerId: string
  file: File
  method: AppointmentPaymentMethod
  reference: string
}): Promise<void> {
  const appointment = await getAppointmentById(input.appointmentId)
  if (!appointment) throw new Error('Appointment not found.')

  const isPayer =
    appointment.studentId === input.payerId ||
    appointment.parentId === input.payerId
  if (!isPayer) throw new Error('You cannot submit payment for this booking.')
  if (appointment.status !== 'pending') {
    throw new Error('Payment can only be submitted for pending bookings.')
  }
  if (appointment.paymentStatus !== 'unpaid') {
    throw new Error('Payment has already been submitted for this booking.')
  }

  const { url } = await uploadAppointmentPaymentProof(input.appointmentId, input.file)
  const paymentStatus: AppointmentPaymentStatus =
    appointment.mode === 'online' ? 'paid' : 'proof_submitted'

  await updateDoc(doc(db, 'appointments', input.appointmentId), {
    paymentStatus,
    paymentMethod: input.method,
    paymentProofUrl: url,
    paymentReference: input.reference.trim(),
    paymentSubmittedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  })
}

export async function markAppointmentBalanceReceived(appointmentId: string, tutorId: string): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (appointment.tutorId !== tutorId) throw new Error('Only the assigned tutor can confirm payment.')
  if (appointment.mode !== 'home' || appointment.balanceDue <= 0) {
    throw new Error('No remaining balance is due for this booking.')
  }
  if (appointment.status !== 'confirmed' && appointment.status !== 'completed') {
    throw new Error('Balance can only be marked after the booking is confirmed.')
  }

  await updateDoc(doc(db, 'appointments', appointmentId), {
    balancePaidAt: new Date().toISOString(),
    paymentStatus: 'paid',
    updatedAt: serverTimestamp(),
  })
}

export async function markAppointmentRefunded(
  appointmentId: string,
  adminId: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')

  await updateDoc(doc(db, 'appointments', appointmentId), {
    paymentStatus: 'refunded',
    refundMarkedAt: new Date().toISOString(),
    refundMarkedBy: adminId,
    updatedAt: serverTimestamp(),
  })
}

export async function expireUnpaidAppointmentsForUser(userId: string): Promise<number> {
  const [studentSnap, parentSnap] = await Promise.all([
    getDocs(query(collection(db, 'appointments'), where('studentId', '==', userId))),
    getDocs(query(collection(db, 'appointments'), where('parentId', '==', userId))),
  ])

  const docs = new Map<string, (typeof studentSnap.docs)[number]>()
  for (const docSnap of [...studentSnap.docs, ...parentSnap.docs]) {
    docs.set(docSnap.id, docSnap)
  }

  const now = Date.now()
  let expired = 0

  for (const docSnap of docs.values()) {
    const data = docSnap.data()
    if (data.status !== 'pending') continue
    if ((data.paymentStatus as string | undefined) !== 'unpaid') continue
    const dueAt = data.paymentDueAt as string | undefined
    if (!dueAt || new Date(dueAt).getTime() > now) continue

    await updateDoc(docSnap.ref, {
      status: 'cancelled',
      cancellationReason: 'payment_timeout',
      updatedAt: serverTimestamp(),
    })
    expired += 1
  }

  return expired
}

export async function expireUnpaidAppointmentsForTutor(tutorId: string): Promise<number> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('tutorId', '==', tutorId)),
  )

  const now = Date.now()
  let expired = 0

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data()
    if (data.status !== 'pending') continue
    if ((data.paymentStatus as string | undefined) !== 'unpaid') continue
    const dueAt = data.paymentDueAt as string | undefined
    if (!dueAt || new Date(dueAt).getTime() > now) continue

    await updateDoc(docSnap.ref, {
      status: 'cancelled',
      cancellationReason: 'payment_timeout',
      updatedAt: serverTimestamp(),
    })
    expired += 1
  }

  return expired
}

export async function listRefundableAppointmentsForAdmin(): Promise<import('@/types/appointment').Appointment[]> {
  const { mapAppointment } = await import('./appointments')
  const snapshot = await getDocs(collection(db, 'appointments'))
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .filter(
      (appointment) =>
        appointment.paymentStatus === 'proof_submitted' ||
        appointment.paymentStatus === 'paid' ||
        appointment.paymentStatus === 'balance_due',
    )
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}
