import type { TutoringMode } from './tutor'

export type AppointmentStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'completed'

export type AppointmentPaymentStatus =
  | 'unpaid'
  | 'proof_submitted'
  | 'paid'
  | 'balance_due'
  | 'refunded'

export type AppointmentPaymentMethod = 'gcash' | 'maya'

export interface Appointment {
  id: string
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  parentId: string | null
  subject: string
  mode: TutoringMode
  scheduledAt: string
  durationMinutes: number
  status: AppointmentStatus
  notes: string
  createdAt: string
  updatedAt: string
  hourlyRate: number
  sessionFee: number
  amountRequiredNow: number
  balanceDue: number
  paymentStatus: AppointmentPaymentStatus
  paymentMethod: AppointmentPaymentMethod | null
  paymentProofUrl: string | null
  paymentReference: string | null
  paymentDueAt: string
  paymentSubmittedAt: string | null
  termsAcceptedAt: string | null
  termsAcceptedBy: string | null
  sessionHomeAddress: string | null
  balancePaidAt: string | null
  cancellationReason: string | null
  refundMarkedAt: string | null
  refundMarkedBy: string | null
}

export interface BookableSlot {
  value: string
  label: string
}
