import { DepositRefundInfoButton } from '@/components/booking/DepositRefundInfoButton'
import { SessionRulesCard } from '@/components/booking/SessionRulesCard'
import type { Appointment } from '@/types/appointment'
import type { UserRole } from '@/types'

interface AppointmentPolicyLinksProps {
  role: UserRole
  appointment: Appointment
  showSessionRules?: boolean
  showDepositRefund?: boolean
}

/** Minimal Session rules / Deposit refund links — card bottom-right across workplaces. */
export function AppointmentPolicyLinks({
  role,
  appointment,
  showSessionRules = false,
  showDepositRefund = false,
}: AppointmentPolicyLinksProps) {
  if (!showSessionRules && !showDepositRefund) return null

  return (
    <div className="appt-policy-bar" aria-label="Session policies">
      {showSessionRules ? <SessionRulesCard role={role} asModal minimal /> : null}
      {showSessionRules && showDepositRefund ? (
        <span className="appt-policy-bar-sep" aria-hidden>
          ·
        </span>
      ) : null}
      {showDepositRefund ? (
        <DepositRefundInfoButton role={role} appointment={appointment} minimal />
      ) : null}
    </div>
  )
}
