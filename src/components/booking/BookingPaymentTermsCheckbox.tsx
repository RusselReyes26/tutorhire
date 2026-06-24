import { Link } from 'react-router-dom'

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
  return (
    <label className={`flex items-start gap-3 text-sm ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        required
      />
      <span style={{ color: 'var(--text-secondary, #475569)', lineHeight: 1.5 }}>
        I have read and agree to the{' '}
        <Link
          to="/booking-payment-terms"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand-600 hover:underline"
        >
          Booking Payment & Cancellation Terms
        </Link>
        , including the 24-hour payment deadline, deposit rules, and home-session address policy.
      </span>
    </label>
  )
}
