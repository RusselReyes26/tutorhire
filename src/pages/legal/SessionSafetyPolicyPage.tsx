import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  SESSION_SAFETY_POLICY_INTRO,
  SESSION_SAFETY_POLICY_SECTIONS,
  SESSION_SAFETY_POLICY_TITLE,
} from '@/constants/sessionSafetyPolicy'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'

export function SessionSafetyPolicyPage() {
  return (
    <LegalDocumentLayout
      title={SESSION_SAFETY_POLICY_TITLE}
      subtitle="Home visit safety, online video sessions, messaging rules, and reporting conduct issues."
      relatedLinks={[
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
        { label: 'Student eligibility policy', to: STUDENT_ELIGIBILITY_PATH },
        { label: 'Account suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={SESSION_SAFETY_POLICY_INTRO} />
      {SESSION_SAFETY_POLICY_SECTIONS.map((section) => (
        <LegalDocumentSection
          key={section.title}
          id={'id' in section ? section.id : undefined}
          title={section.title}
          paragraphs={section.paragraphs}
        />
      ))}
    </LegalDocumentLayout>
  )
}
