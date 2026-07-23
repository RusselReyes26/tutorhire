import { Icon } from '@iconify/react'
import type { Appointment } from '@/types/appointment'

type StepState = 'todo' | 'active' | 'done'

function refundStepState(appointment: Appointment): StepState {
  if (appointment.paymentStatus === 'refunded') return 'done'
  if (
    appointment.refundStatus === 'proof_submitted' ||
    appointment.refundStatus === 'disputed' ||
    appointment.refundStatus === 'overdue'
  ) {
    return 'done'
  }
  if (appointment.refundStatus === 'requested') return 'active'
  return 'todo'
}

function confirmStepState(appointment: Appointment): StepState {
  if (appointment.paymentStatus === 'refunded') return 'done'
  if (appointment.refundStatus === 'proof_submitted') return 'active'
  if (appointment.refundStatus === 'disputed' || appointment.refundStatus === 'overdue') {
    return 'active'
  }
  return 'todo'
}

function stepClass(state: StepState): string {
  if (state === 'done') return 'done'
  if (state === 'active') return 'active'
  return ''
}

interface BookingRefundStepsProps {
  appointment: Appointment
  compact?: boolean
}

/** Refund asked → Proof sent → Received progress for deposit refund flow. */
export function BookingRefundSteps({ appointment, compact = false }: BookingRefundStepsProps) {
  const refund = refundStepState(appointment)
  const confirm = confirmStepState(appointment)

  return (
    <div
      className={`booking-pay-steps${compact ? ' is-compact' : ''}`}
      aria-label="Refund progress"
    >
      <div className="booking-pay-step">
        <div className="booking-pay-step-num done">
          <Icon icon="ph:check" width={compact ? 10 : 12} />
        </div>
        <span className="booking-pay-step-label done">Refund asked</span>
      </div>
      <div className={`booking-pay-step-line${refund === 'done' ? ' done' : ''}`} />
      <div className="booking-pay-step">
        <div className={`booking-pay-step-num ${stepClass(refund)}`.trim()}>
          {refund === 'done' ? <Icon icon="ph:check" width={compact ? 10 : 12} /> : '2'}
        </div>
        <span className={`booking-pay-step-label ${stepClass(refund)}`.trim()}>Send proof</span>
      </div>
      <div className={`booking-pay-step-line${confirm === 'done' ? ' done' : ''}`} />
      <div className="booking-pay-step">
        <div className={`booking-pay-step-num ${stepClass(confirm)}`.trim()}>
          {confirm === 'done' ? <Icon icon="ph:check" width={compact ? 10 : 12} /> : '3'}
        </div>
        <span className={`booking-pay-step-label ${stepClass(confirm)}`.trim()}>Received</span>
      </div>
    </div>
  )
}
