import { useState, type MouseEvent } from 'react'
import { BookingPolicySummary } from '@/components/booking/BookingPolicySummary'
import { LegalPolicyModal, type LegalPolicyModalKind } from '@/components/legal/LegalPolicyModal'
import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingPayment'
import { BOOKING_PAYMENT_TERMS_TITLE } from '@/constants/platformPolicies'

interface BookingPaymentTermsCheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}

export function BookingPaymentTermsCheckbox({
  checked,
  onChange,
  className = '',
}: BookingPaymentTermsCheckboxProps) {
  const [openPolicy, setOpenPolicy] = useState<LegalPolicyModalKind | null>(null)

  function openPolicyModal(kind: LegalPolicyModalKind, event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    setOpenPolicy(kind)
  }

  return (
    <div className={`space-y-3 ${className}`.trim()}>
      <BookingPolicySummary
        variant="booking"
        onOpenBookingTerms={() => setOpenPolicy('booking-payment')}
      />
      <div className="flex items-start gap-3 text-sm">
        <input
          id="booking-payment-terms"
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          required
        />
        <p style={{ color: 'var(--text-secondary, #475569)', lineHeight: 1.5, margin: 0 }}>
          <label htmlFor="booking-payment-terms" style={{ cursor: 'pointer' }}>
            I have read and agree to the{' '}
          </label>
          <button
            type="button"
            className="font-medium text-brand-600 hover:underline"
            onClick={(e) => openPolicyModal('booking-payment', e)}
          >
            {BOOKING_PAYMENT_TERMS_TITLE}
          </button>
          <label htmlFor="booking-payment-terms" style={{ cursor: 'pointer' }}>
            , including the 24-hour payment deadline, online full payment vs home {BOOKING_HOME_DEPOSIT_PERCENT}% deposit
            rules, home-session address policy, and{' '}
          </label>
          <button
            type="button"
            className="font-medium text-brand-600 hover:underline"
            onClick={(e) => openPolicyModal('student-no-show', e)}
          >
            student no-show policy
          </button>
          <label htmlFor="booking-payment-terms" style={{ cursor: 'pointer' }}>
            .
          </label>
        </p>
      </div>

      <LegalPolicyModal kind={openPolicy} onClose={() => setOpenPolicy(null)} />
    </div>
  )
}
