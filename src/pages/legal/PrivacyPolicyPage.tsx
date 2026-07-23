import { TERMS_OF_SERVICE_PATH } from '@/constants/platformLegal'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  PRIVACY_POLICY_INTRO,
  PRIVACY_POLICY_SECTIONS,
} from '@/constants/privacyPolicy'
import { PRIVACY_POLICY_TITLE } from '@/constants/platformLegal'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'

export function PrivacyPolicyPage() {
  return (
    <LegalDocumentLayout
      title={PRIVACY_POLICY_TITLE}
      subtitle="How TutorHire collects, uses, stores, and protects personal information across the platform."
      relatedLinks={[
        { label: 'Terms of Service', to: TERMS_OF_SERVICE_PATH },
        { label: 'Student eligibility', to: STUDENT_ELIGIBILITY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={PRIVACY_POLICY_INTRO} />
      {PRIVACY_POLICY_SECTIONS.map((section) => (
        <LegalDocumentSection key={section.title} title={section.title} paragraphs={section.paragraphs} />
      ))}
    </LegalDocumentLayout>
  )
}
