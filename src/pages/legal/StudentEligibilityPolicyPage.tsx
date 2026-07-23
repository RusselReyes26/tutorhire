import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'
import {
  STUDENT_ELIGIBILITY_POLICY_INTRO,
  STUDENT_ELIGIBILITY_POLICY_TITLE,
  STUDENT_ELIGIBILITY_SECTIONS,
} from '@/constants/studentEligibilityPolicy'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'

export function StudentEligibilityPolicyPage() {
  return (
    <LegalDocumentLayout
      title={STUDENT_ELIGIBILITY_POLICY_TITLE}
      subtitle="Age requirements, parent linking rules, and who may book or message tutors on TutorHire."
      relatedLinks={[
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
        { label: 'Account suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={STUDENT_ELIGIBILITY_POLICY_INTRO} />
      {STUDENT_ELIGIBILITY_SECTIONS.map((section) => (
        <LegalDocumentSection key={section.title} title={section.title} paragraphs={section.paragraphs} />
      ))}
    </LegalDocumentLayout>
  )
}
