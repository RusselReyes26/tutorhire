import { Link } from 'react-router-dom'
import {
  BOOKING_CANCELLATION_POLICY,
  BOOKING_DEPOSIT_AMOUNT,
  BOOKING_PAYMENT_DUE_HOURS,
  BOOKING_PAYMENT_TERMS_SUMMARY,
} from '@/constants/bookingPayment'

export function BookingPaymentTermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-sm text-slate-500">
        <Link to="/" className="text-brand-600 hover:underline">
          Home
        </Link>
      </p>
      <h1 className="mt-4 text-3xl font-semibold text-slate-900">Booking payment & cancellation terms</h1>
      <p className="mt-2 text-sm text-slate-600">
        These terms apply when students or parents book tutoring sessions on TutorHire (Rosario, Batangas).
      </p>

      <section className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Payment rules</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
          {BOOKING_PAYMENT_TERMS_SUMMARY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Amounts</h2>
        <p className="text-sm text-slate-700">
          <strong>Online sessions:</strong> full session fee must be paid via GCash or Maya before the tutor can
          confirm.
        </p>
        <p className="text-sm text-slate-700">
          <strong>Home-based sessions:</strong> a ₱{BOOKING_DEPOSIT_AMOUNT} deposit is required within{' '}
          {BOOKING_PAYMENT_DUE_HOURS} hours. The remaining balance is paid in person when the tutor arrives.
        </p>
        <p className="text-sm text-slate-700">
          Payments are sent <strong>directly to the tutor&apos;s GCash or Maya number</strong> shown at booking time.
          TutorHire does not hold session funds.
        </p>
      </section>

      <section className="mt-6 space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-lg font-semibold text-amber-950">Cancellation & trust</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-amber-950">
          <li>{BOOKING_CANCELLATION_POLICY.paymentTimeoutLabel}</li>
          <li>{BOOKING_CANCELLATION_POLICY.tutorNoShow}</li>
          <li>{BOOKING_CANCELLATION_POLICY.studentNoShow}</li>
          <li>{BOOKING_CANCELLATION_POLICY.homeAddress}</li>
        </ul>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Tutor responsibilities</h2>
        <p className="mt-2 text-sm text-slate-700">
          Tutors must keep accurate GCash/Maya details on their profile, review payment screenshots before confirming
          a booking, and only mark in-person balance as received after it is actually collected.
        </p>
      </section>
    </div>
  )
}
