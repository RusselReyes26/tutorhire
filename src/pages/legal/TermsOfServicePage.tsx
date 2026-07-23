import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'
import { TERMS_OF_SERVICE_TITLE, PRIVACY_POLICY_PATH } from '@/constants/platformLegal'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  TERMS_OF_SERVICE_INTRO,
  TERMS_OF_SERVICE_SECTIONS,
} from '@/constants/termsOfService'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'

export function TermsOfServicePage() {
  return (
    <LegalDocumentLayout
      title={TERMS_OF_SERVICE_TITLE}
      subtitle="The master agreement for students, parents, tutors, and everyone using TutorHire in Rosario, Batangas."
      relatedLinks={[
        { label: 'Privacy Policy', to: PRIVACY_POLICY_PATH },
        { label: 'Student eligibility', to: STUDENT_ELIGIBILITY_PATH },
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
        { label: 'Account suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={TERMS_OF_SERVICE_INTRO} />
      {TERMS_OF_SERVICE_SECTIONS.map((section) => (
        <LegalDocumentSection key={section.title} title={section.title} paragraphs={section.paragraphs} />
      ))}
    </LegalDocumentLayout>
  )
}
