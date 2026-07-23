import { useState } from 'react'
import {
  BOOKING_PAYMENT_DUE_HOURS,
  BOOKING_PAYMENT_TERMS_SUMMARY,
} from '@/constants/bookingPayment'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'

type BookingPolicySummaryVariant = 'booking' | 'payment'

interface BookingPolicySummaryProps {
  variant?: BookingPolicySummaryVariant
  className?: string
  onOpenBookingTerms?: () => void
}

export function BookingPolicySummary({
  variant = 'booking',
  className = '',
  onOpenBookingTerms,
}: BookingPolicySummaryProps) {
  const [openTerms, setOpenTerms] = useState(false)

  const bullets =
    variant === 'payment'
      ? [
          BOOKING_PAYMENT_TERMS_SUMMARY[0],
          BOOKING_PAYMENT_TERMS_SUMMARY[1],
          `Submit GCash/Maya proof within ${BOOKING_PAYMENT_DUE_HOURS} hours or the booking is auto-cancelled.`,
          'Payment goes directly to your tutor — TutorHire does not hold session funds.',
          BOOKING_PAYMENT_TERMS_SUMMARY[3],
        ]
      : [
          BOOKING_PAYMENT_TERMS_SUMMARY[0],
          BOOKING_PAYMENT_TERMS_SUMMARY[1],
          BOOKING_PAYMENT_TERMS_SUMMARY[2],
          BOOKING_PAYMENT_TERMS_SUMMARY[4],
        ]

  function openBookingTerms() {
    if (onOpenBookingTerms) {
      onOpenBookingTerms()
      return
    }
    setOpenTerms(true)
  }

  return (
    <div className={`policy-summary-box ${className}`.trim()}>
      <p className="policy-summary-box__title">Before you continue</p>
      <ul className="policy-summary-box__list">
        {bullets.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="policy-summary-box__footer">
        <button type="button" className="policy-summary-box__link" onClick={openBookingTerms}>
          Read full booking &amp; payment terms
        </button>
      </p>
      <SuspensionBanRefundEffectNote variant="compact" />

      {!onOpenBookingTerms && (
        <LegalPolicyModal
          kind={openTerms ? 'booking-payment' : null}
          onClose={() => setOpenTerms(false)}
        />
      )}
    </div>
  )
}
