import { Icon } from '@iconify/react'
import type { Appointment } from '@/types/appointment'

type StepState = 'todo' | 'active' | 'done'

function payStepState(appointment: Appointment): StepState {
  if (
    appointment.status === 'confirmed' ||
    appointment.status === 'completed' ||
    appointment.paymentStatus === 'proof_submitted' ||
    appointment.paymentStatus === 'paid' ||
    appointment.paymentStatus === 'balance_due' ||
    appointment.paymentStatus === 'refunded'
  ) {
    return 'done'
  }
  if (appointment.status === 'pending' && appointment.paymentStatus === 'unpaid') {
    return 'active'
  }
  return 'todo'
}

function confirmStepState(appointment: Appointment): StepState {
  if (appointment.status === 'confirmed' || appointment.status === 'completed') {
    return 'done'
  }
  if (
    appointment.status === 'pending' &&
    (appointment.paymentStatus === 'proof_submitted' ||
      appointment.paymentStatus === 'paid' ||
      appointment.paymentStatus === 'balance_due')
  ) {
    return 'active'
  }
  return 'todo'
}

function stepClass(state: StepState): string {
  if (state === 'done') return 'done'
  if (state === 'active') return 'active'
  return ''
}

interface BookingPayStepsProps {
  appointment: Appointment
  /** Smaller layout for appointment cards */
  compact?: boolean
}

/** Booked → Pay → Confirmed progress for learner booking flow. */
export function BookingPaySteps({ appointment, compact = false }: BookingPayStepsProps) {
  const pay = payStepState(appointment)
  const confirm = confirmStepState(appointment)

  return (
    <div className={`booking-pay-steps${compact ? ' is-compact' : ''}`} aria-label="Booking progress">
      <div className="booking-pay-step">
        <div className="booking-pay-step-num done">
          <Icon icon="ph:check" width={compact ? 10 : 12} />
        </div>
        <span className="booking-pay-step-label done">Booked</span>
      </div>
      <div className={`booking-pay-step-line${pay === 'done' ? ' done' : ''}`} />
      <div className="booking-pay-step">
        <div className={`booking-pay-step-num ${stepClass(pay)}`.trim()}>
          {pay === 'done' ? <Icon icon="ph:check" width={compact ? 10 : 12} /> : '2'}
        </div>
        <span className={`booking-pay-step-label ${stepClass(pay)}`.trim()}>Pay</span>
      </div>
      <div className={`booking-pay-step-line${confirm === 'done' ? ' done' : ''}`} />
      <div className="booking-pay-step">
        <div className={`booking-pay-step-num ${stepClass(confirm)}`.trim()}>
          {confirm === 'done' ? <Icon icon="ph:check" width={compact ? 10 : 12} /> : '3'}
        </div>
        <span className={`booking-pay-step-label ${stepClass(confirm)}`.trim()}>Confirmed</span>
      </div>
    </div>
  )
}
