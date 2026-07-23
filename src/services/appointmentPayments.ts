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
import { uploadAppointmentPaymentProof, uploadAppointmentRefundProof } from './storage'
import {
  canConfirmRefund,
  canDisputeRefund,
  canRequestDepositRefund,
  canSubmitRefundProof,
  isRefundPayer,
  REFUND_AUTO_CONFIRMED_BY,
  refundConfirmDeadlineFromNow,
  refundDeadlineFromNow,
  resolveRefundConfirmDeadline,
  shouldAutoStartDeclineRefund,
} from '@/utils/refundFlow'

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

export async function requestAppointmentRefund(
  appointmentId: string,
  requesterId: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (!isRefundPayer(appointment, requesterId)) {
    throw new Error('Only the student or linked parent can request a refund.')
  }
  if (!canRequestDepositRefund(appointment)) {
    throw new Error('This booking is not eligible for a deposit refund request.')
  }

  await updateDoc(doc(db, 'appointments', appointmentId), {
    refundStatus: 'requested',
    refundRequestedAt: new Date().toISOString(),
    refundRequestedBy: requesterId,
    refundDeadlineAt: refundDeadlineFromNow(),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Backfill refund request for paid tutor-fault bookings (decline or
 * Cancel & refund) that never started the proof flow.
 */
export async function ensurePaidDeclineRefund(
  appointmentId: string,
): Promise<boolean> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment || !shouldAutoStartDeclineRefund(appointment)) return false

  await updateDoc(doc(db, 'appointments', appointmentId), {
    refundStatus: 'requested',
    refundRequestedAt: new Date().toISOString(),
    refundRequestedBy: appointment.parentId ?? appointment.studentId,
    refundDeadlineAt: refundDeadlineFromNow(),
    updatedAt: serverTimestamp(),
  })
  return true
}

export async function submitAppointmentRefundProof(input: {
  appointmentId: string
  tutorId: string
  file: File
  method: AppointmentPaymentMethod
  reference: string
}): Promise<void> {
  const appointment = await getAppointmentById(input.appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (appointment.tutorId !== input.tutorId) {
    throw new Error('Only the assigned tutor can submit refund proof.')
  }
  if (!canSubmitRefundProof(appointment)) {
    throw new Error('No refund proof is required for this booking right now.')
  }

  const { url } = await uploadAppointmentRefundProof(input.appointmentId, input.file)

  const proofSubmittedAt = new Date().toISOString()

  await updateDoc(doc(db, 'appointments', input.appointmentId), {
    refundStatus: 'proof_submitted',
    refundProofUrl: url,
    refundProofReference: input.reference.trim(),
    refundProofMethod: input.method,
    refundProofSubmittedAt: proofSubmittedAt,
    refundConfirmDeadlineAt: refundConfirmDeadlineFromNow(),
    updatedAt: serverTimestamp(),
  })
}

export async function confirmAppointmentRefund(
  appointmentId: string,
  confirmerId: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (!isRefundPayer(appointment, confirmerId)) {
    throw new Error('Only the student or linked parent can confirm a refund.')
  }
  if (!canConfirmRefund(appointment)) {
    throw new Error('There is no refund proof waiting for your confirmation.')
  }

  await updateDoc(doc(db, 'appointments', appointmentId), {
    paymentStatus: 'refunded',
    refundStatus: null,
    refundConfirmedAt: new Date().toISOString(),
    refundConfirmedBy: confirmerId,
    updatedAt: serverTimestamp(),
  })
}

export async function disputeAppointmentRefund(
  appointmentId: string,
  confirmerId: string,
  note?: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (!isRefundPayer(appointment, confirmerId)) {
    throw new Error('Only the student or linked parent can dispute a refund.')
  }
  if (!canDisputeRefund(appointment)) {
    throw new Error('There is no refund proof available to dispute.')
  }

  await updateDoc(doc(db, 'appointments', appointmentId), {
    refundStatus: 'disputed',
    refundDisputedAt: new Date().toISOString(),
    refundDisputeNote: note?.trim().slice(0, 500) ?? '',
    updatedAt: serverTimestamp(),
  })
}

/** Marks overdue refund requests when tutor missed the proof deadline. */
export async function syncOverdueRefundRequests(): Promise<number> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('refundStatus', '==', 'requested')),
  )
  const now = Date.now()
  let updated = 0

  for (const docSnap of snapshot.docs) {
    const deadline = docSnap.data().refundDeadlineAt as string | undefined
    if (!deadline || new Date(deadline).getTime() > now) continue

    await updateDoc(docSnap.ref, {
      refundStatus: 'overdue',
      updatedAt: serverTimestamp(),
    })
    updated += 1
  }

  return updated
}

/**
 * If student/parent does not confirm or dispute within 24h of proof upload,
 * mark the refund as received automatically.
 */
export async function syncUnconfirmedRefundReceipts(): Promise<number> {
  const snapshot = await getDocs(
    query(collection(db, 'appointments'), where('refundStatus', '==', 'proof_submitted')),
  )
  const now = Date.now()
  let updated = 0

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data()
    const deadline = resolveRefundConfirmDeadline({
      refundConfirmDeadlineAt: (data.refundConfirmDeadlineAt as string | null) ?? null,
      refundProofSubmittedAt: (data.refundProofSubmittedAt as string | null) ?? null,
    })
    if (!deadline || new Date(deadline).getTime() > now) continue

    await updateDoc(docSnap.ref, {
      paymentStatus: 'refunded',
      refundStatus: null,
      refundConfirmedAt: new Date().toISOString(),
      refundConfirmedBy: REFUND_AUTO_CONFIRMED_BY,
      refundConfirmDeadlineAt: deadline,
      updatedAt: serverTimestamp(),
    })
    updated += 1
  }

  return updated
}

export async function syncRefundAutomations(): Promise<{ overdue: number; autoConfirmed: number }> {
  const [overdue, autoConfirmed] = await Promise.all([
    syncOverdueRefundRequests(),
    syncUnconfirmedRefundReceipts(),
  ])
  return { overdue, autoConfirmed }
}

export async function markAppointmentRefunded(
  appointmentId: string,
  adminId: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')

  await updateDoc(doc(db, 'appointments', appointmentId), {
    paymentStatus: 'refunded',
    refundStatus: null,
    refundMarkedAt: new Date().toISOString(),
    refundMarkedBy: adminId,
    updatedAt: serverTimestamp(),
  })
}

/** Close an overdue/disputed refund without marking the payment as refunded. */
export async function dismissAppointmentRefundEscalation(
  appointmentId: string,
  adminId: string,
): Promise<void> {
  const appointment = await getAppointmentById(appointmentId)
  if (!appointment) throw new Error('Appointment not found.')
  if (
    appointment.refundStatus !== 'disputed' &&
    appointment.refundStatus !== 'overdue'
  ) {
    throw new Error('Only overdue or disputed refunds can be dismissed.')
  }

  await updateDoc(doc(db, 'appointments', appointmentId), {
    refundStatus: null,
    refundDismissedAt: new Date().toISOString(),
    refundDismissedBy: adminId,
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

  await syncRefundAutomations().catch(() => {
    /* best-effort alongside payment expiry */
  })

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

  await syncRefundAutomations().catch(() => {
    /* best-effort alongside payment expiry */
  })

  return expired
}

export async function listAdminRefundEscalations(): Promise<import('@/types/appointment').Appointment[]> {
  const { mapAppointment } = await import('./appointments')
  await syncRefundAutomations()

  const snapshot = await getDocs(collection(db, 'appointments'))
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .filter(
      (appointment) =>
        appointment.refundStatus === 'disputed' || appointment.refundStatus === 'overdue',
    )
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

/** @deprecated Use listAdminRefundEscalations */
export async function listRefundableAppointmentsForAdmin(): Promise<import('@/types/appointment').Appointment[]> {
  return listAdminRefundEscalations()
}
