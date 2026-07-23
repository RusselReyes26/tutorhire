import { Link } from 'react-router-dom'
import {
  REFUND_CONFIRM_DEADLINE_HOURS,
  REFUND_PROOF_DEADLINE_HOURS,
} from '@/constants/bookingPayment'
import { TUTOR_REFUND_POLICY_PATH } from '@/constants/platformPolicies'
import { TUTOR_REFUND_POLICY_SUMMARY } from '@/constants/tutorRefundPolicy'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'
import type { UserRole } from '@/types'

interface RefundPolicySummaryProps {
  role: UserRole
  className?: string
}

export function RefundPolicySummary({ role, className = '' }: RefundPolicySummaryProps) {
  const isTutor = role === 'tutor'

  const steps = isTutor
    ? [
        `Send the refund via GCash or Maya within ${REFUND_PROOF_DEADLINE_HOURS} hours.`,
        'Upload proof and reference number in this panel.',
        `The student has ${REFUND_CONFIRM_DEADLINE_HOURS} hours to confirm receipt or dispute — no response auto-closes as received.`,
        'Missed proof deadlines or disputes may be escalated to TutorHire admin.',
      ]
    : [
        'Request a refund here if the tutor cancelled or no-showed.',
        `The tutor must send the refund and upload proof within ${REFUND_PROOF_DEADLINE_HOURS} hours.`,
        `Review the proof within ${REFUND_CONFIRM_DEADLINE_HOURS} hours — confirm “I received the refund” or dispute if needed.`,
        `If you do nothing for ${REFUND_CONFIRM_DEADLINE_HOURS} hours after proof is uploaded, the refund is marked received automatically. Overdue or disputed cases go to TutorHire admin.`,
      ]

  return (
    <div className={`policy-summary-box policy-summary-box--refund ${className}`.trim()}>
      <p className="policy-summary-box__title">How refunds work</p>
      <ol className="policy-summary-box__list policy-summary-box__list--ordered">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="policy-summary-box__footer">
        {TUTOR_REFUND_POLICY_SUMMARY[0]}{' '}
        <Link to={TUTOR_REFUND_POLICY_PATH} target="_blank" rel="noopener noreferrer">
          Full tutor refund policy
        </Link>
      </p>
      <SuspensionBanRefundEffectNote />
    </div>
  )
}
