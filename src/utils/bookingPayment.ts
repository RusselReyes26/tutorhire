import { BOOKING_DEPOSIT_AMOUNT, BOOKING_PAYMENT_DUE_HOURS } from '@/constants/bookingPayment'
import type { Appointment, AppointmentPaymentStatus } from '@/types/appointment'
import type { TutoringMode } from '@/types/tutor'

export interface SessionPaymentQuote {
  sessionFee: number
  amountRequiredNow: number
  balanceDue: number
}

export function calculateSessionPayment(
  hourlyRate: number,
  durationMinutes: number,
  mode: TutoringMode,
): SessionPaymentQuote {
  const sessionFee = Math.round(hourlyRate * (durationMinutes / 60))
  if (mode === 'online') {
    return {
      sessionFee,
      amountRequiredNow: sessionFee,
      balanceDue: 0,
    }
  }

  const deposit = Math.min(BOOKING_DEPOSIT_AMOUNT, sessionFee)
  return {
    sessionFee,
    amountRequiredNow: deposit,
    balanceDue: Math.max(0, sessionFee - deposit),
  }
}

export function paymentDueAtFromNow(hours = BOOKING_PAYMENT_DUE_HOURS): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
}

export function isPaymentOverdue(appointment: Appointment): boolean {
  if (appointment.paymentStatus !== 'unpaid') return false
  return Date.now() > new Date(appointment.paymentDueAt).getTime()
}

export function canTutorConfirmPayment(appointment: Appointment): boolean {
  return (
    appointment.status === 'pending' &&
    (appointment.paymentStatus === 'proof_submitted' || appointment.paymentStatus === 'paid')
  )
}

export function canRevealHomeAddress(appointment: Appointment): boolean {
  if (appointment.mode !== 'home') return false
  return (
    appointment.paymentStatus === 'proof_submitted' ||
    appointment.paymentStatus === 'paid' ||
    appointment.paymentStatus === 'balance_due' ||
    appointment.status === 'confirmed' ||
    appointment.status === 'completed'
  )
}

export function paymentStatusLabel(status: AppointmentPaymentStatus): string {
  const labels: Record<AppointmentPaymentStatus, string> = {
    unpaid: 'Payment required',
    proof_submitted: 'Payment proof submitted',
    paid: 'Paid in full',
    balance_due: 'Deposit paid — balance at session',
    refunded: 'Refunded',
  }
  return labels[status]
}

export function formatPaymentDeadline(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return 'Deadline passed'
  const hours = Math.floor(ms / (60 * 60 * 1000))
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000))
  if (hours >= 1) return `${hours}h ${minutes}m left to pay`
  return `${minutes}m left to pay`
}

export function requiredPaymentLabel(appointment: Appointment): string {
  if (appointment.mode === 'online') {
    return `Full session fee: ₱${appointment.amountRequiredNow}`
  }
  return `Deposit: ₱${appointment.amountRequiredNow}${
    appointment.balanceDue > 0 ? ` · Balance at home: ₱${appointment.balanceDue}` : ''
  }`
}
