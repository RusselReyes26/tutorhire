import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { PRIVACY_POLICY_PATH } from '@/constants/platformLegal'
import {
  PARENT_VERIFICATION_TERMS_INTRO,
  PARENT_VERIFICATION_TERMS_SECTIONS,
  PARENT_VERIFICATION_TERMS_TITLE,
} from '@/constants/parentVerificationTerms'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'

export function ParentVerificationTermsPage() {
  return (
    <LegalDocumentLayout
      title={PARENT_VERIFICATION_TERMS_TITLE}
      subtitle="ID verification requirements, review process, and obligations for verified parents."
      relatedLinks={[
        { label: 'Student eligibility policy', to: STUDENT_ELIGIBILITY_PATH },
        { label: 'Privacy policy', to: PRIVACY_POLICY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={PARENT_VERIFICATION_TERMS_INTRO} />
      {PARENT_VERIFICATION_TERMS_SECTIONS.map((section) => (
        <LegalDocumentSection key={section.title} title={section.title} paragraphs={section.paragraphs} />
      ))}
    </LegalDocumentLayout>
  )
}
