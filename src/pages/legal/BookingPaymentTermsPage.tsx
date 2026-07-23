import {
  BOOKING_CANCELLATION_POLICY,
  BOOKING_HOME_DEPOSIT_PERCENT,
  BOOKING_PAYMENT_DUE_HOURS,
  BOOKING_PAYMENT_TERMS_SUMMARY,
} from '@/constants/bookingPayment'
import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import {
  TUTOR_REFUND_POLICY_PARAGRAPHS,
  TUTOR_REFUND_POLICY_TITLE,
} from '@/constants/tutorRefundPolicy'
import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'
import {
  STUDENT_NO_SHOW_POLICY_PARAGRAPHS,
  STUDENT_NO_SHOW_POLICY_TITLE,
} from '@/constants/studentNoShowPolicy'
import { BOOKING_PAYMENT_TERMS_TITLE } from '@/constants/platformPolicies'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import {
  LegalDocumentCallout,
  LegalDocumentListSection,
  LegalDocumentSection,
  LegalInlineLink,
} from '@/components/legal/LegalDocumentParts'

export function BookingPaymentTermsPage() {
  return (
    <LegalDocumentLayout
      title={BOOKING_PAYMENT_TERMS_TITLE}
      subtitle="Payment rules, deposits, cancellations, no-shows, and refund obligations when booking tutors on TutorHire."
      relatedLinks={[
        { label: 'Account suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
      ]}
    >
      <LegalDocumentListSection title="Payment rules" items={BOOKING_PAYMENT_TERMS_SUMMARY} />

      <LegalDocumentCallout title="Amounts" variant="info">
        <p>
          <strong>Online sessions:</strong> 100% of the session fee must be paid via GCash or Maya before the tutor
          can confirm. Online bookings do not use a partial deposit.
        </p>
        <p>
          <strong>Home-based sessions only:</strong> a {BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee is
          required within {BOOKING_PAYMENT_DUE_HOURS} hours. The session fee is the tutor&apos;s hourly rate × session
          duration (for example, a 30-minute session is half the hourly rate). The remaining balance is paid in person
          when the tutor arrives.
        </p>
        <p>
          Payments are sent <strong>directly to the tutor&apos;s GCash or Maya number</strong> shown at booking time.
          TutorHire does not hold session funds. Deposit refunds are based on the deposit or advance amount you paid
          for that booking (not a fixed peso amount).
        </p>
      </LegalDocumentCallout>

      <LegalDocumentCallout
        title="Cancellation & trust"
        variant="warning"
        items={[
          BOOKING_CANCELLATION_POLICY.paymentTimeoutLabel,
          BOOKING_CANCELLATION_POLICY.tutorNoShow,
          BOOKING_CANCELLATION_POLICY.studentNoShow,
          BOOKING_CANCELLATION_POLICY.studentCancellationNotice,
          BOOKING_CANCELLATION_POLICY.homeAddress,
        ]}
      >
        <p>
          See the full{' '}
          <a href="#student-no-show-policy" className="legal-doc__inline-link">
            Student No-Show and Cancellation Policy
          </a>{' '}
          below.
        </p>
      </LegalDocumentCallout>

      <LegalDocumentSection
        title="Tutor responsibilities"
        paragraphs={[
          'Tutors must keep accurate GCash/Maya details on their profile, review payment screenshots before confirming a booking, and only mark in-person balance as received after it is actually collected.',
        ]}
      />

      <LegalDocumentCallout
        id="student-no-show-policy"
        title={STUDENT_NO_SHOW_POLICY_TITLE}
        variant="violet"
        paragraphs={STUDENT_NO_SHOW_POLICY_PARAGRAPHS}
      />

      <LegalDocumentCallout
        id="tutor-refund-policy"
        title={TUTOR_REFUND_POLICY_TITLE}
        variant="rose"
        paragraphs={TUTOR_REFUND_POLICY_PARAGRAPHS}
      />

      <LegalDocumentSection
        id="suspension-ban-refund-effect"
        title={SUSPENSION_BAN_REFUND_EFFECT_TITLE}
        paragraphs={[...SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS]}
      />

      <LegalDocumentSection title="Account suspension & bans">
        <p>
          TutorHire may temporarily suspend or permanently ban accounts that violate these terms or community
          standards. See the{' '}
          <LegalInlineLink to={ACCOUNT_SUSPENSION_POLICY_PATH}>
            Account Suspension, Restrictions &amp; Permanent Ban Policy
          </LegalInlineLink>{' '}
          for escalation rules, role-specific effects, and appeals.
        </p>
      </LegalDocumentSection>
    </LegalDocumentLayout>
  )
}
