import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  ACCOUNT_SUSPENSION_POLICY_INTRO,
  ACCOUNT_SUSPENSION_POLICY_SECTIONS,
  ACCOUNT_SUSPENSION_POLICY_SUMMARY,
  ACCOUNT_SUSPENSION_POLICY_TITLE,
} from '@/constants/accountSuspensionPolicy'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import {
  LegalDocumentCallout,
  LegalDocumentIntro,
  LegalDocumentSection,
} from '@/components/legal/LegalDocumentParts'

export function AccountSuspensionPolicyPage() {
  return (
    <LegalDocumentLayout
      title={ACCOUNT_SUSPENSION_POLICY_TITLE}
      subtitle="How TutorHire handles warnings, temporary suspensions, escalating penalties, and permanent bans."
      relatedLinks={[
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
        { label: 'Student eligibility policy', to: STUDENT_ELIGIBILITY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={ACCOUNT_SUSPENSION_POLICY_INTRO} />

      <LegalDocumentCallout
        title="Quick summary"
        variant="warning"
        items={ACCOUNT_SUSPENSION_POLICY_SUMMARY}
      />

      {ACCOUNT_SUSPENSION_POLICY_SECTIONS.map((section) => (
        <LegalDocumentSection key={section.title} title={section.title} paragraphs={section.paragraphs} />
      ))}
    </LegalDocumentLayout>
  )
}
