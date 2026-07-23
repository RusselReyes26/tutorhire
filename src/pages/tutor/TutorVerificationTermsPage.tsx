import { Link } from 'react-router-dom'
import { VERIFICATION_FEE } from '@/constants/verification'
import { TUTOR_AGE_REQUIREMENT_SHORT } from '@/constants/tutorEligibility'
import {
  TUTOR_REFUND_POLICY_PARAGRAPHS,
  TUTOR_REFUND_POLICY_TITLE,
} from '@/constants/tutorRefundPolicy'
import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'

export function TutorVerificationTermsPage() {
  return (
    <>
      <Link to="/tutor/verification" className="text-sm text-brand-600 hover:underline">
        ← Back to verification
      </Link>

      <article className="prose prose-slate mt-6 max-w-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900">Tutor Verification Terms & Conditions</h2>
        <p className="mt-4 text-sm text-slate-600">Last updated: June 2026</p>

        <section className="mt-6 space-y-4 text-sm text-slate-700">
          <p>
            By submitting a tutor verification application on TutorHire, you agree to the following
            terms:
          </p>

          <h3 className="text-lg font-semibold text-slate-900">1. Eligibility</h3>
          <p>{TUTOR_AGE_REQUIREMENT_SHORT}</p>
          <p>
            You represent that the date of birth on your TutorHire tutor account is accurate. Birth
            date cannot be changed after registration.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">2. Verification fee</h3>
          <p>
            A one-time verification fee of ₱{VERIFICATION_FEE} is required to process your
            application. Payment must be made via the methods shown on the verification page, and
            proof of payment must be uploaded with your application.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">3. Document authenticity</h3>
          <p>
            You confirm that all submitted documents (government ID, diplomas, certificates, and
            credentials) are genuine and belong to you. Submitting false or forged documents may
            result in permanent account suspension.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">4. Review process</h3>
          <p>
            TutorHire administrators will review your application and payment proof. Approval is not
            guaranteed. Unverified tutors cannot receive booking requests on the platform.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">5. Rejection & re-submission</h3>
          <p>
            If your application is rejected, you may correct your submission and re-apply once
            within 30 days at no additional charge. Refunds are handled case-by-case for
            administrative errors. Fraudulent submissions are not eligible for refund.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">6. Platform use</h3>
          <p>
            Only verified tutors may accept bookings, manage appointments, and create assignments.
            TutorHire reserves the right to revoke verification if platform policies are violated.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">7. {TUTOR_REFUND_POLICY_TITLE}</h3>
          {TUTOR_REFUND_POLICY_PARAGRAPHS.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}

          <h4 className="text-base font-semibold text-slate-900">{SUSPENSION_BAN_REFUND_EFFECT_TITLE}</h4>
          {SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}

          <p>
            See also the{' '}
            <Link to="/booking-payment-terms#tutor-refund-policy" className="text-brand-600 hover:underline">
              full refund policy
            </Link>{' '}
            on the Booking Payment Terms page.
          </p>
        </section>
      </article>
    </>
  )
}
