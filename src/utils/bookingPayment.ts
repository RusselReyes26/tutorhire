import { BOOKING_HOME_DEPOSIT_PERCENT, BOOKING_PAYMENT_DUE_HOURS } from '@/constants/bookingPayment'
import type { Appointment, AppointmentPaymentStatus } from '@/types/appointment'
import type { TutoringMode } from '@/types/tutor'

export interface SessionPaymentQuote {
  sessionFee: number
  amountRequiredNow: number
  balanceDue: number
}

/** Home only: rounded 20% of session fee. Online and other modes: full session fee. */
export function homeDepositAmount(sessionFee: number): number {
  return Math.round((sessionFee * BOOKING_HOME_DEPOSIT_PERCENT) / 100)
}

export function calculateSessionPayment(
  hourlyRate: number,
  durationMinutes: number,
  mode: TutoringMode,
): SessionPaymentQuote {
  const sessionFee = Math.round(hourlyRate * (durationMinutes / 60))
  if (mode === 'home') {
    const deposit = Math.min(sessionFee, homeDepositAmount(sessionFee))
    return {
      sessionFee,
      amountRequiredNow: deposit,
      balanceDue: Math.max(0, sessionFee - deposit),
    }
  }

  return {
    sessionFee,
    amountRequiredNow: sessionFee,
    balanceDue: 0,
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

export function canRevealSessionAddress(appointment: Appointment): boolean {
  if (appointment.mode !== 'home') return false
  if (appointment.meetingPlace === 'tutor_home') return true
  return (
    appointment.paymentStatus === 'proof_submitted' ||
    appointment.paymentStatus === 'paid' ||
    appointment.paymentStatus === 'balance_due' ||
    appointment.status === 'confirmed' ||
    appointment.status === 'completed'
  )
}

export function stripGatedSessionAddress(appointment: Appointment): Appointment {
  if (canRevealSessionAddress(appointment)) return appointment
  return {
    ...appointment,
    sessionBarangay: null,
    sessionAddressLine: null,
    sessionAddress: null,
    sessionHomeAddress: null,
  }
}

/** @deprecated Use canRevealSessionAddress */
export function canRevealHomeAddress(appointment: Appointment): boolean {
  return canRevealSessionAddress(appointment)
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

/** Home session still waiting for tutor to confirm cash balance. */
export function needsDoorBalanceConfirm(appointment: Appointment): boolean {
  return (
    (appointment.status === 'confirmed' || appointment.status === 'completed') &&
    appointment.mode === 'home' &&
    appointment.paymentStatus === 'balance_due' &&
    appointment.balanceDue > 0
  )
}

export function sessionEndTimeMs(appointment: Appointment): number {
  return (
    new Date(appointment.scheduledAt).getTime() + appointment.durationMinutes * 60 * 1000
  )
}

/** Soft UI nudge: session ended, door balance not marked yet. */
export function isDoorBalanceNudgeActive(appointment: Appointment): boolean {
  return needsDoorBalanceConfirm(appointment) && Date.now() > sessionEndTimeMs(appointment)
}

/** Bell notification: still unpaid 1 hour after session end. */
export const DOOR_BALANCE_REMINDER_AFTER_MS = 60 * 60 * 1000

export function isDoorBalanceNotificationDue(appointment: Appointment): boolean {
  return (
    needsDoorBalanceConfirm(appointment) &&
    Date.now() >= sessionEndTimeMs(appointment) + DOOR_BALANCE_REMINDER_AFTER_MS
  )
}

export function pickDoorBalanceNudgeAppointment(
  appointments: Appointment[],
): Appointment | null {
  const candidates = appointments
    .filter(isDoorBalanceNudgeActive)
    .sort((a, b) => sessionEndTimeMs(b) - sessionEndTimeMs(a))
  return candidates[0] ?? null
}
